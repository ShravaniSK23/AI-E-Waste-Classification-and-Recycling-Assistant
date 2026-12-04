"""Convert the reference MobileNetV2 `.keras` archive to ONNX without TensorFlow.

Reads `config.json` and `model.weights.h5` directly from `models/mobilenet_v2.keras`
and constructs a mathematically equivalent ONNX graph (`models/mobilenet_v2.onnx`)
with NHWC input `(batch, 96, 96, 3)` float32 in `[0, 255]` and softmax output
`(batch, 4)`.
"""

from __future__ import annotations

import json
import os
import tempfile
import zipfile
from pathlib import Path
from typing import Any

import h5py
import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

DEFAULT_KERAS_PATH = (
    Path(__file__).resolve().parent.parent / "models" / "mobilenet_v2.keras"
)
DEFAULT_ONNX_PATH = (
    Path(__file__).resolve().parent.parent / "models" / "mobilenet_v2.onnx"
)

LAYER_TYPE_TO_H5_PREFIX = {
    "InputLayer": "input_layer",
    "Conv2D": "conv2d",
    "DepthwiseConv2D": "depthwise_conv2d",
    "BatchNormalization": "batch_normalization",
    "ReLU": "re_lu",
    "ZeroPadding2D": "zero_padding2d",
    "Add": "add",
}


def _extract_inbound_names(layer_cfg: dict[str, Any]) -> list[str]:
    inbound: list[str] = []
    for node in layer_cfg.get("inbound_nodes", []):
        for arg in node.get("args", []):
            if isinstance(arg, list):
                for item in arg:
                    if isinstance(item, dict) and item.get("class_name") == "__keras_tensor__":
                        inbound.append(item["config"]["keras_history"][0])
            elif isinstance(arg, dict) and arg.get("class_name") == "__keras_tensor__":
                inbound.append(arg["config"]["keras_history"][0])
    return inbound


def convert_mobilenet_keras_to_onnx(
    keras_path: Path = DEFAULT_KERAS_PATH,
    onnx_path: Path = DEFAULT_ONNX_PATH,
) -> Path:
    """Convert `mobilenet_v2.keras` directly into an ONNX model file."""
    if not keras_path.is_file():
        raise FileNotFoundError(f"Keras model file not found: {keras_path}")

    with zipfile.ZipFile(keras_path, "r") as zf:
        config = json.loads(zf.read("config.json").decode("utf-8"))
        weights_bytes = zf.read("model.weights.h5")

    with tempfile.NamedTemporaryFile(suffix=".h5", delete=False) as tmp:
        tmp.write(weights_bytes)
        tmp_h5_path = tmp.name

    try:
        with h5py.File(tmp_h5_path, "r") as hf:
            nodes: list[onnx.NodeProto] = []
            initializers: list[onnx.TensorProto] = []
            tensor_names: dict[str, str] = {}

            def add_const(name: str, arr: np.ndarray) -> str:
                initializers.append(numpy_helper.from_array(arr, name=name))
                return name

            # Input: NHWC (batch, 96, 96, 3), float32 in [0, 255]
            input_name = "input_image"
            tensor_names["input_layer_1"] = input_name

            # Top-level preprocessing: (x / 127.5) - 1.0
            div_const = add_const("preprocess_div", np.array(127.5, dtype=np.float32))
            sub_const = add_const("preprocess_sub", np.array(1.0, dtype=np.float32))
            nodes.append(
                helper.make_node("Div", [input_name, div_const], ["pre_div"])
            )
            nodes.append(
                helper.make_node("Sub", ["pre_div", sub_const], ["pre_sub"])
            )

            # Transpose NHWC -> NCHW for ONNX Conv / BatchNormalization / Pad ops
            perm_nhwc_to_nchw = [0, 3, 1, 2]
            nodes.append(
                helper.make_node(
                    "Transpose",
                    ["pre_sub"],
                    ["mnet_input_nchw"],
                    perm=perm_nhwc_to_nchw,
                )
            )

            # MobileNetV2 functional subgraph
            mnet_cfg = config["config"]["layers"][3]["config"]["layers"]
            mnet_h5 = hf["layers/functional/layers"]
            h5_counts: dict[str, int] = {}
            mnet_tensors: dict[str, str] = {}

            for layer in mnet_cfg:
                cls_name = layer["class_name"]
                lname = layer["name"]
                prefix = LAYER_TYPE_TO_H5_PREFIX[cls_name]
                idx = h5_counts.get(prefix, 0)
                h5_counts[prefix] = idx + 1
                h5_key = prefix if idx == 0 else f"{prefix}_{idx}"

                if cls_name == "InputLayer":
                    mnet_tensors[lname] = "mnet_input_nchw"
                    continue

                inbound = _extract_inbound_names(layer)
                in_tensors = [mnet_tensors[name] for name in inbound]
                out_tensor = f"mnet_{lname}"
                lcfg = layer["config"]

                if cls_name == "ZeroPadding2D":
                    pad = lcfg["padding"]
                    top, bottom = int(pad[0][0]), int(pad[0][1])
                    left, right = int(pad[1][0]), int(pad[1][1])
                    pads_arr = np.array(
                        [0, 0, top, left, 0, 0, bottom, right], dtype=np.int64
                    )
                    pads_name = add_const(f"{lname}_pads", pads_arr)
                    nodes.append(
                        helper.make_node(
                            "Pad", [in_tensors[0], pads_name], [out_tensor], mode="constant"
                        )
                    )

                elif cls_name == "Conv2D":
                    kernel = mnet_h5[h5_key]["vars"]["0"][:].astype(np.float32)
                    # Keras (kh, kw, cin, cout) -> ONNX (cout, cin, kh, kw)
                    kernel_onnx = np.transpose(kernel, (3, 2, 0, 1)).copy()
                    w_name = add_const(f"{lname}_weight", kernel_onnx)
                    strides = [int(s) for s in lcfg["strides"]]
                    kh, kw = kernel.shape[0], kernel.shape[1]
                    auto_pad = "SAME_UPPER" if lcfg["padding"] == "same" else "VALID"
                    nodes.append(
                        helper.make_node(
                            "Conv",
                            [in_tensors[0], w_name],
                            [out_tensor],
                            kernel_shape=[kh, kw],
                            strides=strides,
                            auto_pad=auto_pad,
                        )
                    )

                elif cls_name == "DepthwiseConv2D":
                    kernel = mnet_h5[h5_key]["vars"]["0"][:].astype(np.float32)
                    # Keras (kh, kw, cin, 1) -> ONNX (cin, 1, kh, kw) with group=cin
                    kh, kw, cin, mult = kernel.shape
                    kernel_onnx = np.transpose(kernel, (2, 3, 0, 1)).reshape(
                        cin * mult, 1, kh, kw
                    ).copy()
                    w_name = add_const(f"{lname}_weight", kernel_onnx)
                    strides = [int(s) for s in lcfg["strides"]]
                    auto_pad = "SAME_UPPER" if lcfg["padding"] == "same" else "VALID"
                    nodes.append(
                        helper.make_node(
                            "Conv",
                            [in_tensors[0], w_name],
                            [out_tensor],
                            kernel_shape=[kh, kw],
                            strides=strides,
                            group=cin,
                            auto_pad=auto_pad,
                        )
                    )

                elif cls_name == "BatchNormalization":
                    gamma = add_const(
                        f"{lname}_gamma", mnet_h5[h5_key]["vars"]["0"][:].astype(np.float32)
                    )
                    beta = add_const(
                        f"{lname}_beta", mnet_h5[h5_key]["vars"]["1"][:].astype(np.float32)
                    )
                    mean = add_const(
                        f"{lname}_mean", mnet_h5[h5_key]["vars"]["2"][:].astype(np.float32)
                    )
                    var = add_const(
                        f"{lname}_var", mnet_h5[h5_key]["vars"]["3"][:].astype(np.float32)
                    )
                    eps = float(lcfg.get("epsilon", 1e-3))
                    nodes.append(
                        helper.make_node(
                            "BatchNormalization",
                            [in_tensors[0], gamma, beta, mean, var],
                            [out_tensor],
                            epsilon=eps,
                        )
                    )

                elif cls_name == "ReLU":
                    min_val = add_const(f"{lname}_min", np.array(0.0, dtype=np.float32))
                    max_v = lcfg.get("max_value")
                    if max_v is not None:
                        max_val = add_const(
                            f"{lname}_max", np.array(float(max_v), dtype=np.float32)
                        )
                        nodes.append(
                            helper.make_node(
                                "Clip", [in_tensors[0], min_val, max_val], [out_tensor]
                            )
                        )
                    else:
                        nodes.append(helper.make_node("Relu", [in_tensors[0]], [out_tensor]))

                elif cls_name == "Add":
                    nodes.append(helper.make_node("Add", in_tensors, [out_tensor]))

                else:
                    raise ValueError(f"Unsupported layer class: {cls_name}")

                mnet_tensors[lname] = out_tensor

            mnet_last_name = mnet_cfg[-1]["name"]
            mnet_out_nchw = mnet_tensors[mnet_last_name]

            # GlobalAveragePooling2D over spatial dims (H, W) -> (N, 1280)
            nodes.append(
                helper.make_node(
                    "GlobalAveragePool", [mnet_out_nchw], ["gap_4d"]
                )
            )
            nodes.append(
                helper.make_node("Flatten", ["gap_4d"], ["gap_2d"], axis=1)
            )

            # Dense 1: (1280, 64) + ReLU
            d1_w = add_const("dense_features_w", hf["layers/dense/vars/0"][:].astype(np.float32))
            d1_b = add_const("dense_features_b", hf["layers/dense/vars/1"][:].astype(np.float32))
            nodes.append(helper.make_node("MatMul", ["gap_2d", d1_w], ["d1_mm"]))
            nodes.append(helper.make_node("Add", ["d1_mm", d1_b], ["d1_add"]))
            nodes.append(helper.make_node("Relu", ["d1_add"], ["d1_relu"]))

            # Dropout(0.2) is identity at inference time
            # Dense 2: (64, 4) + Softmax
            d2_w = add_const("output_w", hf["layers/dense_1/vars/0"][:].astype(np.float32))
            d2_b = add_const("output_b", hf["layers/dense_1/vars/1"][:].astype(np.float32))
            nodes.append(helper.make_node("MatMul", ["d1_relu", d2_w], ["d2_mm"]))
            nodes.append(helper.make_node("Add", ["d2_mm", d2_b], ["logits"]))
            nodes.append(
                helper.make_node("Softmax", ["logits"], ["probabilities"], axis=1)
            )

            graph = helper.make_graph(
                nodes=nodes,
                name="MobileNetV2_EWaste_Classifier",
                inputs=[
                    helper.make_tensor_value_info(
                        input_name, TensorProto.FLOAT, ["batch", 96, 96, 3]
                    )
                ],
                outputs=[
                    helper.make_tensor_value_info(
                        "probabilities", TensorProto.FLOAT, ["batch", 4]
                    )
                ],
                initializer=initializers,
            )

            model = helper.make_model(
                graph,
                producer_name="ewaste-keras-to-onnx",
                opset_imports=[helper.make_opsetid("", 17)],
            )
            model.ir_version = 9
            onnx.checker.check_model(model)

            onnx_path.parent.mkdir(parents=True, exist_ok=True)
            onnx.save(model, str(onnx_path))
            return onnx_path
    finally:
        if os.path.exists(tmp_h5_path):
            os.unlink(tmp_h5_path)


if __name__ == "__main__":
    out = convert_mobilenet_keras_to_onnx()
    print(f"Exported ONNX model to {out} ({out.stat().st_size} bytes)")


import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  Flame,
  FlaskConical,
  Info,
  Leaf,
  MessageSquareText,
  PackageCheck,
  Recycle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { PageContainer } from '../components/common/PageContainer'
import { useClassification } from '../hooks/useClassification'
import {
  formatCategoryLabel,
  formatFileSize,
} from '../utils/imageValidation'

export function Results() {
  const navigate = useNavigate()
  const {
    previewUrl,
    classificationResult,
    guidanceError,
    classificationTimestamp,
    resultSource,
    isHistoricalView,
    historicalThumbnail,
    clearSelectedImage,
    resetClassification,
    prepareAssistantContext,
  } = useClassification()

  const displayImageUrl = previewUrl || historicalThumbnail

  if (!classificationResult) {
    return (
      <section className="py-14 sm:py-20">
        <PageContainer>
          <EmptyState
            icon={Camera}
            title="No classification result available"
            description="Upload or capture an electronic waste image in the E-Waste Scanner to view classification output and recycling guidance."
            actionLabel="Scan E-Waste"
            actionTo="/scan"
          />
        </PageContainer>
      </section>
    )
  }

  const {
    classification_mode,
    predicted_category,
    confidence,
    is_confident,
    confidence_threshold,
    uncertainty_notice,
    model_id,
    inference_time_ms,
    top_predictions,
    identified_object,
    is_electronic,
    appears_discarded_or_damaged,
    visible_condition,
    alternative_identification,
    hazardous_components,
    identification_explanation,
    image,
    recycling_guidance,
    llm_explanation,
  } = classificationResult

  const hasNumericConfidence =
    typeof confidence === 'number' && !Number.isNaN(confidence)
  const confidencePercent = hasNumericConfidence
    ? Math.round(confidence * 100)
    : null
  const thresholdPercent =
    typeof confidence_threshold === 'number' &&
    !Number.isNaN(confidence_threshold)
      ? Math.round(confidence_threshold * 100)
      : null
  const isNonElectronic =
    is_electronic === false || predicted_category === 'non_electronic'
  const categoryLabel = formatCategoryLabel(predicted_category)
  const formattedTime = classificationTimestamp
    ? new Date(classificationTimestamp).toLocaleString()
    : 'Just now'

  const handleScanAnother = () => {
    resetClassification()
    clearSelectedImage()
    navigate('/scan')
  }

  const handleAskAssistant = () => {
    prepareAssistantContext(classificationResult, { source: resultSource })
    navigate('/assistant')
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        {/* Header Bar */}
        <div className="flex flex-col gap-4 border-b border-[#DCE4DA] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {resultSource === 'mock' ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14532D]/20 bg-[#ECFCCB] px-3 py-1 text-xs font-semibold text-[#14532D]">
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Simulated Demo Result</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  <span>Backend Classification Result</span>
                </span>
              )}
              <span className="text-xs text-[#4A5A50]">
                Classified: {formattedTime}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
              Classification Summary
            </h1>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" size="md" onClick={handleScanAnother}>
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>Scan Another Item</span>
            </Button>
            <Button variant="primary" size="md" onClick={handleAskAssistant}>
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              <span>Ask AI Assistant</span>
            </Button>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Uploaded Image & Metadata */}
          <div className="eco-card p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#14532D]">
                {isHistoricalView ? 'Saved Historical Thumbnail' : 'Analyzed Image'}
              </h2>
              {isHistoricalView && (
                <span className="rounded-full border border-[#DCE4DA] bg-[#F8FAF7] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A5A50]">
                  Saved Thumbnail
                </span>
              )}
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE4DA] bg-[#F1F5EF]">
              {displayImageUrl ? (
                <img
                  src={displayImageUrl}
                  alt={
                    isHistoricalView
                      ? `Saved historical thumbnail for ${categoryLabel}`
                      : `Classified e-waste item: ${categoryLabel}`
                  }
                  className="max-h-72 w-full object-contain"
                />
              ) : (
                <div className="flex h-52 flex-col items-center justify-center gap-2 text-xs text-[#4A5A50]">
                  <Camera className="h-6 w-6 text-[#14532D]/50" aria-hidden="true" />
                  <span>
                    {isHistoricalView
                      ? 'Thumbnail unavailable for this saved record'
                      : 'Image preview unavailable'}
                  </span>
                </div>
              )}
            </div>

            {image && (
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs">
                <div>
                  <dt className="font-medium text-[#4A5A50]">Filename</dt>
                  <dd className="mt-1 truncate font-semibold text-[#17211B]">
                    {image.filename || 'Uploaded image'}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#4A5A50]">Format</dt>
                  <dd className="mt-1 font-semibold text-[#17211B]">
                    {image.format}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#4A5A50]">Dimensions</dt>
                  <dd className="mt-1 font-semibold text-[#17211B]">
                    {image.width} × {image.height} px
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[#4A5A50]">Size</dt>
                  <dd className="mt-1 font-semibold text-[#17211B]">
                    {formatFileSize(image.size_bytes)}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          {/* Right: Prediction & Guidance */}
          <div className="space-y-6 lg:col-span-7">
            {/* Prediction & Confidence Card */}
            <div className="eco-card p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#4A5A50]">
                    Predicted Category
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-[#14532D] sm:text-3xl">
                    {identified_object || categoryLabel}
                  </h2>
                  <p className="mt-1 text-xs text-[#4A5A50]">
                    Canonical category:{' '}
                    <code className="rounded bg-[#F1F5EF] px-1.5 py-0.5 text-[#17211B]">
                      {predicted_category}
                    </code>
                    {classification_mode && (
                      <span className="ml-2 uppercase text-[#4A5A50]">
                        · {classification_mode} mode
                      </span>
                    )}
                  </p>
                </div>

                {isNonElectronic ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                    <Info className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                    <span>Non-Electronic Item</span>
                  </span>
                ) : is_confident ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                    <span>Confident Identification</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    <span>Uncertain Identification</span>
                  </span>
                )}
              </div>

              {/* Confidence Bar (CNN / Demo) or Vision Identification Status */}
              {confidencePercent !== null ? (
                <div className="mt-6">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-semibold text-[#17211B]">
                      Confidence Score
                    </span>
                    <span className="text-lg font-extrabold text-[#14532D]">
                      {confidencePercent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Prediction confidence percentage"
                    aria-valuenow={confidencePercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2 h-3 w-full overflow-hidden rounded-full border border-[#DCE4DA] bg-[#F1F5EF]"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        is_confident ? 'bg-[#10B981]' : 'bg-amber-500'
                      }`}
                      style={{ width: `${confidencePercent}%` }}
                    />
                  </div>
                  {thresholdPercent !== null && (
                    <p className="mt-2 text-xs text-[#4A5A50]">
                      Backend confidence threshold: {thresholdPercent}% (
                      {is_confident
                        ? 'meets or exceeds threshold'
                        : 'below threshold — treat with caution'}
                      )
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs text-[#4A5A50]">
                  <p className="font-semibold text-[#17211B]">
                    Identification Status:{' '}
                    <span className="text-[#14532D]">
                      {isNonElectronic
                        ? 'Non-Electronic Object Detected'
                        : is_confident
                          ? 'Confident Multimodal Identification'
                          : 'Uncertain — Needs Verification'}
                    </span>
                  </p>
                  <p className="mt-1">
                    Multimodal vision classification does not emit fabricated
                    numerical probabilities; certainty is determined from
                    structured visual evidence.
                  </p>
                </div>
              )}

              {/* Vision Observation Details */}
              {(visible_condition ||
                appears_discarded_or_damaged ||
                alternative_identification ||
                identification_explanation ||
                (Array.isArray(hazardous_components) &&
                  hazardous_components.length > 0)) && (
                <div className="mt-5 space-y-3 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs">
                  {identification_explanation && (
                    <p className="leading-relaxed text-[#17211B]">
                      <strong className="font-semibold text-[#14532D]">
                        Visual Analysis:
                      </strong>{' '}
                      {identification_explanation}
                    </p>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {visible_condition && (
                      <div>
                        <p className="font-medium text-[#4A5A50]">
                          Visible Condition
                        </p>
                        <p className="mt-0.5 font-semibold text-[#17211B]">
                          {visible_condition}
                        </p>
                      </div>
                    )}
                    {appears_discarded_or_damaged && (
                      <div>
                        <p className="font-medium text-[#4A5A50]">
                          Appears Discarded / Damaged
                        </p>
                        <p className="mt-0.5 font-semibold capitalize text-[#17211B]">
                          {appears_discarded_or_damaged}
                        </p>
                      </div>
                    )}
                  </div>
                  {alternative_identification && (
                    <p className="text-[#4A5A50]">
                      <strong className="font-semibold text-[#17211B]">
                        Alternative Possibility:
                      </strong>{' '}
                      {alternative_identification}
                    </p>
                  )}
                  {Array.isArray(hazardous_components) &&
                    hazardous_components.length > 0 && (
                      <div>
                        <p className="font-medium text-[#4A5A50]">
                          Potential Hazardous Components
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {hazardous_components.map((comp) => (
                            <span
                              key={comp}
                              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
                            >
                              {comp}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

              {/* Model Identifier & Inference Time */}
              {(model_id || typeof inference_time_ms === 'number') && (
                <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-xs sm:grid-cols-2">
                  {model_id && (
                    <div>
                      <dt className="flex items-center gap-1.5 font-medium text-[#4A5A50]">
                        <Cpu className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                        <span>Model Identifier</span>
                      </dt>
                      <dd className="mt-1 font-semibold text-[#17211B]">
                        <code>{model_id}</code>
                      </dd>
                    </div>
                  )}
                  {typeof inference_time_ms === 'number' && (
                    <div>
                      <dt className="font-medium text-[#4A5A50]">Inference Time</dt>
                      <dd className="mt-1 font-semibold text-[#17211B]">
                        {inference_time_ms.toFixed(2)} ms
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {/* Top Predictions */}
              {Array.isArray(top_predictions) && top_predictions.length > 0 && (
                <div className="mt-5 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#14532D]">
                    <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                    <span>Top Predictions</span>
                  </div>
                  <ul className="mt-3 space-y-2.5">
                    {top_predictions.map((cand) => {
                      const pct = Math.round(cand.confidence * 1000) / 10
                      return (
                        <li key={cand.category} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#17211B]">
                              {formatCategoryLabel(cand.category)}
                            </span>
                            <span className="font-semibold text-[#14532D]">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4DA]">
                            <div
                              className="h-full rounded-full bg-[#10B981]"
                              style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                            />
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {/* Uncertainty Warning */}
              {!is_confident && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-left"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-amber-950">
                        Low Confidence — Verify Before Disposal
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-amber-900">
                        {uncertainty_notice ||
                          'The prediction confidence is below the configured threshold. Please capture another clear, well-lit photo before acting on disposal instructions.'}
                      </p>
                      <div className="mt-3">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleScanAnother}
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Retake / Scan Another Item</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Recycling Guidance Section */}
            <div className="eco-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE4DA] pb-4">
                <h2 className="text-lg font-bold text-[#17211B]">
                  Recycling &amp; Disposal Guidance
                </h2>
                {recycling_guidance?.is_illustrative && (
                  <span className="rounded-full border border-[#DCE4DA] bg-[#F8FAF7] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A5A50]">
                    Illustrative Guidance
                  </span>
                )}
              </div>

              {!is_confident && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                  Because this prediction is uncertain, any recycling guidance
                  is withheld or non-definitive until a clearer scan is confirmed.
                </p>
              )}

              {recycling_guidance && is_confident ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                      <Info className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                      <span>Category Description</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4A5A50]">
                      {recycling_guidance.description}
                    </p>
                  </div>

                  {recycling_guidance.recyclability && (
                    <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                        <CheckCircle2 className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                        <span>Recyclability</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                        {recycling_guidance.recyclability}
                      </p>
                      {Array.isArray(recycling_guidance.recoverable_materials) &&
                        recycling_guidance.recoverable_materials.length > 0 && (
                          <p className="mt-2 text-xs text-[#4A5A50]">
                            <strong className="font-semibold text-[#17211B]">
                              Recoverable Materials:
                            </strong>{' '}
                            {recycling_guidance.recoverable_materials.join(', ')}
                          </p>
                        )}
                    </div>
                  )}

                  <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                      <Recycle className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                      <span>Recycling Recommendation</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                      {recycling_guidance.recycling_recommendation}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                      <PackageCheck
                        className="h-4 w-4 text-[#10B981]"
                        aria-hidden="true"
                      />
                      <span>Disposal Guidance</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                      {recycling_guidance.disposal_guidance}
                    </p>
                  </div>

                  {recycling_guidance.hazardous_materials && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                        <Flame
                          className="h-4 w-4 text-amber-700"
                          aria-hidden="true"
                        />
                        <span>Hazardous Materials</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-amber-950/90">
                        {recycling_guidance.hazardous_materials}
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                      <ShieldAlert
                        className="h-4 w-4 text-amber-700"
                        aria-hidden="true"
                      />
                      <span>Safety Precautions</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-amber-950/90">
                      {recycling_guidance.safety_precautions}
                    </p>
                  </div>

                  {recycling_guidance.environmental_impact && (
                    <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                        <Leaf className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                        <span>Environmental Impact</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                        {recycling_guidance.environmental_impact}
                      </p>
                    </div>
                  )}

                  {recycling_guidance.repair_and_refurbishment && (
                    <div className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                        <Info className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                        <span>Repair &amp; Refurbishment</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                        {recycling_guidance.repair_and_refurbishment}
                      </p>
                    </div>
                  )}

                  <p className="rounded-lg border border-[#DCE4DA] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#4A5A50]">
                    <strong className="font-semibold text-[#17211B]">
                      Disclaimer:
                    </strong>{' '}
                    {recycling_guidance.disclaimer}
                  </p>
                </div>
              ) : isNonElectronic ? (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-800">
                  <p className="font-semibold text-slate-900">
                    Not Identified as Electronic Waste
                  </p>
                  <p className="mt-1.5 leading-relaxed">
                    This item does not appear to be electronic or electrical
                    equipment, so e-waste recycling instructions are intentionally
                    not provided. Dispose of it using regular municipal solid-waste
                    rules, or upload a closer photo if an electronic device was
                    obscured.
                  </p>
                </div>
              ) : (
                is_confident && (
                  <div className="mt-5 rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] p-5 text-sm text-[#4A5A50]">
                    <p className="font-semibold text-[#17211B]">
                      Guidance Unavailable for &ldquo;{categoryLabel}&rdquo;
                    </p>
                    <p className="mt-1.5 leading-relaxed">
                      {guidanceError?.message ||
                        'No matching recycling guidance entry was returned by the knowledge base for this category.'}
                    </p>
                  </div>
                )
              )}

              {llm_explanation && (
                <div className="mt-5 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
                    <Sparkles className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                    <span>Assistant Explanation</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#17211B]">
                    {llm_explanation}
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button to="/" variant="ghost" size="md">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to Home</span>
              </Button>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleScanAnother}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Scan Another Item</span>
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleAskAssistant}
                >
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  <span>Ask AI Assistant</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  )
}

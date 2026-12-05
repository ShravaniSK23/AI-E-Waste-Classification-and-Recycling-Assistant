import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  FlaskConical,
  MessageSquareText,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { Button } from '../components/common/Button'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { DemoModeIndicator } from '../components/common/DemoModeIndicator'
import { ErrorMessage } from '../components/common/ErrorMessage'
import { LoadingSpinner } from '../components/common/LoadingSpinner'
import { PageContainer } from '../components/common/PageContainer'
import { useClassification } from '../hooks/useClassification'
import { normalizeApiError } from '../services/apiErrors'
import {
  askAssistant,
  MAX_ASSISTANT_QUESTION_LENGTH,
} from '../services/assistantService'
import { getEnvConfig } from '../utils/env'
import { formatCategoryLabel } from '../utils/imageValidation'

const GENERAL_SUGGESTED_QUESTIONS = [
  'How can I recycle my old smartphone?',
  'How should I dispose of a damaged battery?',
  'Can electronic cables be recycled?',
  'Why is electronic waste harmful?',
  'What should I do before recycling an old phone?',
  'How should I dispose of a circuit board?',
  'What electronics should not go into household waste?',
]

function buildContextQuestions(category, identifiedObject) {
  const label = identifiedObject || formatCategoryLabel(category)
  return [
    `What safety precautions apply to ${label}?`,
    `How should I prepare ${label} before drop-off?`,
    `Give me battery precautions for the same photo I uploaded.`,
  ]
}

export function Assistant() {
  const { useMockApi } = getEnvConfig()
  const { assistantContext, clearAssistantContext } = useClassification()

  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [inputError, setInputError] = useState(null)
  const [isSending, setIsSending] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)

  const abortRef = useRef(null)
  const inFlightRef = useRef(false)
  const threadEndRef = useRef(null)

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort()
        abortRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (threadEndRef.current && typeof threadEndRef.current.scrollIntoView === 'function') {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages, isSending])

  const suggestedQuestions = useMemo(() => {
    if (assistantContext?.predicted_category) {
      return [
        ...buildContextQuestions(
          assistantContext.predicted_category,
          assistantContext.recycling_context?.identified_object,
        ),
        ...GENERAL_SUGGESTED_QUESTIONS.slice(0, 4),
      ]
    }
    return GENERAL_SUGGESTED_QUESTIONS
  }, [assistantContext])

  const trimmedLength = inputValue.trim().length
  const overLimit = inputValue.length > MAX_ASSISTANT_QUESTION_LENGTH

  const submitQuestion = async (rawQuestion, { retryMessageId = null } = {}) => {
    const question = String(rawQuestion || '').trim()
    if (!question) {
      setInputError('Please enter a question before sending.')
      return
    }
    if (question.length > MAX_ASSISTANT_QUESTION_LENGTH) {
      setInputError(
        `Questions cannot exceed ${MAX_ASSISTANT_QUESTION_LENGTH} characters.`,
      )
      return
    }
    if (isSending || inFlightRef.current) {
      return
    }

    setInputError(null)

    const userMsgId =
      retryMessageId || `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    const timestamp = new Date().toISOString()

    if (retryMessageId) {
      setMessages((prev) =>
        prev.filter((m) => m.id !== retryMessageId && m.retryForId !== retryMessageId),
      )
    }

    const userEntry = {
      id: userMsgId,
      role: 'user',
      content: question,
      timestamp,
    }

    setMessages((prev) => [...prev, userEntry])
    if (!retryMessageId) {
      setInputValue('')
    }

    const controller = new AbortController()
    abortRef.current = controller
    inFlightRef.current = true
    setIsSending(true)

    const historyForRequest = messages
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          m.id !== retryMessageId &&
          m.retryForId !== retryMessageId,
      )
      .slice(-12)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }))

    try {
      const response = await askAssistant(
        {
          question,
          predicted_category: assistantContext?.predicted_category || null,
          recycling_context: assistantContext?.recycling_context ?? null,
          conversation_history: historyForRequest,
        },
        {
          signal: controller.signal,
          useMockApi,
        },
      )

      setMessages((prev) => [
        ...prev,
        {
          id: `ast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          content: response.answer,
          timestamp: new Date().toISOString(),
          provider: response.provider,
          model: response.model,
          note: response.note,
          isMock: useMockApi,
        },
      ])
    } catch (error) {
      const normalized = normalizeApiError(error)
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          role: 'error',
          content: normalized.message,
          isCancelled: normalized.isCancelled,
          failedQuestion: question,
          retryForId: userMsgId,
          timestamp: new Date().toISOString(),
        },
      ])
    } finally {
      inFlightRef.current = false
      abortRef.current = null
      setIsSending(false)
    }
  }

  const handleCancelPending = () => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submitQuestion(inputValue)
    }
  }

  const handleCopy = async (id, text) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text)
        setCopiedId(id)
        setTimeout(() => setCopiedId(null), 1800)
      }
    } catch {
      // Ignore clipboard permission errors cleanly.
    }
  }

  const handleConfirmClear = () => {
    setMessages([])
    setInputError(null)
    setConfirmClearOpen(false)
  }

  return (
    <section className="py-10 sm:py-14">
      <PageContainer>
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-[#DCE4DA] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14532D]">
              <MessageSquareText
                className="h-3.5 w-3.5 text-[#10B981]"
                aria-hidden="true"
              />
              <span>AI Recycling Assistant</span>
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17211B] sm:text-3xl">
              Ask About Responsible E-Waste Disposal
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5A50] sm:text-base">
              {useMockApi
                ? 'Running in Demo Mode with deterministic illustrative guidance responses until the backend Gemini integration is configured.'
                : 'Connected to POST /api/assistant. Individual questions and optional classification context are sent to the backend.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <DemoModeIndicator compact />
            {messages.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                disabled={isSending}
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Conversation</span>
              </Button>
            )}
          </div>
        </div>

        {/* Active Classification Context Banner */}
        {assistantContext && (
          <div
            className={`mt-6 rounded-xl border p-4 ${
              assistantContext.is_confident === false
                ? 'border-amber-300 bg-amber-50'
                : 'border-[#10B981]/30 bg-[#ECFDF5]'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {assistantContext.is_confident === false ? (
                    <AlertTriangle
                      className="h-4 w-4 text-amber-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <Sparkles
                      className="h-4 w-4 text-[#14532D]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm font-bold text-[#17211B]">
                    Active Scan Context:{' '}
                    {formatCategoryLabel(assistantContext.predicted_category)}
                  </span>
                  <span className="rounded-full border border-[#DCE4DA] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                    {assistantContext.source === 'real'
                      ? 'Backend Scan'
                      : 'Demo Scan'}
                  </span>
                  {assistantContext.is_confident === false && (
                    <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      Uncertain Identification
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-[#4A5A50]">
                  {assistantContext.is_confident === false
                    ? 'Note: The attached classification had low confidence and is not a confirmed identification. Verify your item before following disposal advice.'
                    : 'Your questions will include this predicted category and its recycling context when sent to the assistant.'}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={clearAssistantContext}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove Context</span>
              </Button>
            </div>
          </div>
        )}

        {/* Main Chat Layout */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Chat Column */}
          <div className="eco-card flex flex-col overflow-hidden lg:col-span-8">
            {/* Message Thread */}
            <div
              className="flex min-h-[380px] max-h-[540px] flex-col gap-4 overflow-y-auto p-5 sm:p-6"
              aria-live="polite"
              aria-label="Conversation messages"
            >
              {/* Introductory Assistant Greeting */}
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-[#A3E635]">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-xs border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-sm leading-relaxed text-[#17211B]">
                  <p className="font-semibold text-[#14532D]">
                    EcoSort AI Recycling Assistant
                  </p>
                  <p className="mt-1 text-[#4A5A50]">
                    Ask me about safe e-waste disposal, battery precautions, data
                    preparation before recycling, or drop-off practices.
                  </p>
                </div>
              </div>

              {/* Empty state hint before user sends first question */}
              {messages.length === 0 && (
                <div className="my-auto rounded-xl border border-dashed border-[#DCE4DA] bg-[#F8FAF7] p-6 text-center">
                  <p className="text-sm font-semibold text-[#17211B]">
                    Start a conversation
                  </p>
                  <p className="mt-1 text-xs text-[#4A5A50]">
                    Type your own question below or select one of the suggested
                    topics. Conversation history stays in your browser session
                    only.
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex items-start justify-end gap-3">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-xs bg-[#14532D] p-4 text-sm leading-relaxed text-white">
                        <p className="whitespace-pre-line">{msg.content}</p>
                        <p className="mt-2 text-[11px] text-emerald-100/80">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE4DA] bg-white text-[#14532D]">
                        <User className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                  )
                }

                if (msg.role === 'error') {
                  return (
                    <div key={msg.id} className="pl-12">
                      <ErrorMessage
                        title={
                          msg.isCancelled
                            ? 'Request Cancelled'
                            : 'Assistant Request Failed'
                        }
                        message={msg.content}
                        onRetry={
                          !msg.isCancelled && msg.failedQuestion
                            ? () =>
                                submitQuestion(msg.failedQuestion, {
                                  retryMessageId: msg.retryForId,
                                })
                            : undefined
                        }
                        retryLabel="Retry Question"
                      />
                    </div>
                  )
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#10B981]/30 text-[#14532D]">
                      <Bot className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tl-xs border border-[#DCE4DA] bg-[#F8FAF7] p-4 text-sm leading-relaxed text-[#17211B]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {msg.isMock ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFCCB] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                            <FlaskConical
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Simulated Demo Response</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]">
                            <span>
                              {msg.provider || 'Backend Assistant'}
                              {msg.model ? ` · ${msg.model}` : ''}
                            </span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="Copy assistant response"
                          className="inline-flex items-center gap-1 rounded-md border border-[#DCE4DA] bg-white px-2 py-1 text-[11px] font-medium text-[#4A5A50] hover:bg-[#F1F5EF] hover:text-[#17211B]"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check
                                className="h-3 w-3 text-[#10B981]"
                                aria-hidden="true"
                              />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="whitespace-pre-line text-[#17211B]">
                        {msg.content}
                      </p>

                      {msg.note && (
                        <p className="border-t border-[#DCE4DA] pt-2 text-[11px] text-[#4A5A50]">
                          {msg.note}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}

              {isSending && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] p-3.5">
                  <LoadingSpinner
                    size="sm"
                    label={
                      useMockApi
                        ? 'Generating simulated guidance response...'
                        : 'Waiting for backend assistant response...'
                    }
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleCancelPending}
                  >
                    <span>Cancel</span>
                  </Button>
                </div>
              )}

              <div ref={threadEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitQuestion(inputValue)
              }}
              className="border-t border-[#DCE4DA] bg-[#F8FAF7] p-4 sm:p-5"
            >
              <label
                htmlFor="assistant-question-input"
                className="sr-only"
              >
                Ask a recycling question
              </label>
              <textarea
                id="assistant-question-input"
                rows={3}
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value)
                  if (inputError) setInputError(null)
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask about recycling, battery safety, or device preparation... (Enter to send, Shift+Enter for new line)"
                className="eco-input resize-y"
                disabled={isSending}
                maxLength={MAX_ASSISTANT_QUESTION_LENGTH + 50}
              />

              {inputError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {inputError}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span
                  className={`text-xs ${
                    overLimit ? 'font-semibold text-red-700' : 'text-[#4A5A50]'
                  }`}
                >
                  {inputValue.length} / {MAX_ASSISTANT_QUESTION_LENGTH} characters
                </span>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSending || trimmedLength === 0 || overLimit}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{isSending ? 'Sending...' : 'Send Question'}</span>
                </Button>
              </div>
            </form>
          </div>

          {/* Suggested Questions Sidebar */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="eco-card p-6">
              <h2 className="text-base font-bold text-[#17211B]">
                Suggested Questions
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#4A5A50]">
                Select any prompt to send it directly to the assistant.
              </p>

              <div className="mt-4 flex flex-col gap-2">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => submitQuestion(q)}
                    className="rounded-xl border border-[#DCE4DA] bg-[#F8FAF7] px-3.5 py-2.5 text-left text-xs font-medium leading-relaxed text-[#17211B] transition-colors hover:border-[#10B981] hover:bg-[#ECFDF5] disabled:opacity-50 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="eco-card p-6 text-xs leading-relaxed text-[#4A5A50]">
              <p className="font-bold text-[#14532D]">
                Backend Contract Notice
              </p>
              <p className="mt-1.5">
                Each request sends your current <code>question</code>, recent{' '}
                <code>conversation_history</code>, optional{' '}
                <code>predicted_category</code>, and{' '}
                <code>recycling_context</code> to <code>POST /api/assistant</code>.
                Chat history stays in your browser session only.
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-[#17211B]">
                <RefreshCw className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                <span>Real API mode handles HTTP 503 cleanly when Gemini is offline.</span>
              </p>
            </div>
          </aside>
        </div>
      </PageContainer>

      <ConfirmDialog
        isOpen={confirmClearOpen}
        title="Clear Conversation?"
        message="This will remove all messages from your current assistant chat session."
        confirmLabel="Clear Chat"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </section>
  )
}

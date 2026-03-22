import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  BadgeAlert,
  Binary,
  BriefcaseBusiness,
  ChevronDown,
  ChevronRight,
  Building2,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  FileText,
  Flame,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LoaderCircle,
  Radar,
  Newspaper,
  Settings,
  ShieldCheck,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TriangleAlert,
  UploadCloud,
  Users,
} from 'lucide-react'
const DenseAnalyticsDeck = lazy(() => import('./components/DenseAnalyticsDeck.jsx'))
const MarkdownReport = lazy(() => import('./components/MarkdownReport.jsx'))
import InspectableFrame from './components/InspectableFrame.jsx'
import KirkDock from './components/KirkDock.jsx'

const DIFY_ENDPOINT =
  import.meta.env.VITE_DIFY_API_URL ?? 'https://api.dify.ai/v1/workflows/run'
const DIFY_UPLOAD_ENDPOINT =
  import.meta.env.VITE_DIFY_UPLOAD_URL ?? 'https://api.dify.ai/v1/files/upload'
const DIFY_API_KEY = import.meta.env.VITE_DIFY_API_KEY ?? ''
const DIFY_FILE_INPUT_KEY = import.meta.env.VITE_DIFY_FILE_INPUT_KEY ?? 'input1'
const OPENAI_FILES_ENDPOINT = 'https://api.openai.com/v1/files'
const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses'
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY ?? ''
const OPENAI_MODEL = import.meta.env.VITE_OPENAI_MODEL ?? 'gpt-5-mini'
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024

const AI_SIGNAL_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    summary: {
      type: 'object',
      additionalProperties: false,
      properties: {
        document_type: { type: 'string' },
        overall_forensic_score: { type: 'integer' },
        data_confidence: { type: 'integer' },
        external_risk_pressure: { type: 'integer' },
        liquidity_pressure: { type: 'integer' },
        note: { type: 'string' },
      },
      required: [
        'document_type',
        'overall_forensic_score',
        'data_confidence',
        'external_risk_pressure',
        'liquidity_pressure',
        'note',
      ],
    },
    scores: {
      type: 'array',
      minItems: 6,
      maxItems: 8,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string' },
          value: { type: 'integer' },
          tone: { type: 'string', enum: ['healthy', 'warning', 'critical'] },
        },
        required: ['label', 'value', 'tone'],
      },
    },
    benchmark: {
      type: 'array',
      minItems: 4,
      maxItems: 6,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string' },
          value: { type: 'integer' },
          benchmark: { type: 'integer' },
        },
        required: ['label', 'value', 'benchmark'],
      },
    },
    risk_mix: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string' },
          value: { type: 'integer' },
        },
        required: ['label', 'value'],
      },
    },
    scenario_probabilities: {
      type: 'array',
      minItems: 3,
      maxItems: 3,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          label: { type: 'string' },
          value: { type: 'integer' },
        },
        required: ['label', 'value'],
      },
    },
    findings: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: { type: 'string' },
    },
    diligence_questions: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: { type: 'string' },
    },
  },
  required: [
    'summary',
    'scores',
    'benchmark',
    'risk_mix',
    'scenario_probabilities',
    'findings',
    'diligence_questions',
  ],
}

const PIPELINE_STEPS = [
  { label: 'Initializing Vision OCR & Extracting Entity...', start: 0, end: 5 },
  { label: 'Normalizing VAS to IFRS & Structuring JSON...', start: 5, end: 12 },
  { label: 'Querying Exa Search for Legal/Tax Signals...', start: 12, end: 20 },
  { label: 'Running forensic reasoning engine...', start: 20, end: 28 },
  { label: 'Synthesizing AI signal layer & benchmark heuristics...', start: 28, end: Number.POSITIVE_INFINITY },
]

const WORKSPACE_MODULES = [
  { label: 'Engagement Overview', meta: 'Committee landing', icon: LayoutDashboard },
  { label: 'Financial Diagnostics', meta: 'Core balance-sheet tests', icon: BriefcaseBusiness },
  { label: 'External Signals', meta: 'Market and legal scan', icon: Newspaper },
  { label: 'Committee Synthesis', meta: 'Decision-ready memo', icon: ShieldAlert },
  { label: 'Supporting Appendix', meta: 'Raw evidence and notes', icon: FolderKanban },
]

const WORKSPACE_TEAM = [
  { role: 'Engagement Lead', owner: 'Senior M&A Associate', tag: 'Owner' },
  { role: 'Review Forum', owner: 'Investment Committee', tag: 'Decision' },
  { role: 'Coverage Cell', owner: 'Private Equity / Special Sits', tag: 'Workstream' },
]

const NEGATIVE_SIGNAL_REGEX =
  /\b(fraud|lawsuit|unpaid|tax|scandal|embezzlement|insolvency|bribery|probe|sanction|default|violation)\b/gi

const EMPTY_FINANCIALS = {
  current_assets: 0,
  current_liabilities: 0,
  total_debt: 0,
  total_equity: 0,
  net_income: 0,
  operating_cash_flow: 0,
}

const FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

function cleanText(value) {
  return String(value ?? '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/^#+\s*/gm, '')
    .trim()
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Number(value) || 0))
}

function extractResponseText(payload) {
  if (typeof payload?.output_text === 'string' && payload.output_text) {
    return payload.output_text
  }

  const message = Array.isArray(payload?.output)
    ? payload.output.find((item) => item.type === 'message')
    : null
  const textPart = Array.isArray(message?.content)
    ? message.content.find((item) => item.type === 'output_text')
    : null

  return textPart?.text ?? ''
}

function normalizeAiSignal(signal) {
  if (!signal) {
    return null
  }

  return {
    summary: {
      document_type: cleanText(signal.summary?.document_type ?? 'Unknown document'),
      overall_forensic_score: clampScore(signal.summary?.overall_forensic_score),
      data_confidence: clampScore(signal.summary?.data_confidence),
      external_risk_pressure: clampScore(signal.summary?.external_risk_pressure),
      liquidity_pressure: clampScore(signal.summary?.liquidity_pressure),
      note: cleanText(signal.summary?.note ?? ''),
    },
    scores: (signal.scores ?? []).map((item) => ({
      label: cleanText(item.label),
      value: clampScore(item.value),
      tone: item.tone ?? 'warning',
    })),
    benchmark: (signal.benchmark ?? []).map((item) => ({
      label: cleanText(item.label),
      value: clampScore(item.value),
      benchmark: clampScore(item.benchmark),
    })),
    risk_mix: (signal.risk_mix ?? []).map((item) => ({
      label: cleanText(item.label),
      value: clampScore(item.value),
    })),
    scenario_probabilities: (signal.scenario_probabilities ?? []).map((item) => ({
      label: cleanText(item.label),
      value: clampScore(item.value),
    })),
    findings: (signal.findings ?? []).map((item) => cleanText(item)).filter(Boolean),
    diligence_questions: (signal.diligence_questions ?? [])
      .map((item) => cleanText(item))
      .filter(Boolean),
  }
}

function formatDisplayDate(value) {
  if (!value) {
    return 'Undated'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Undated'
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function getDomainLabel(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'external-source'
  }
}

function getSignalMatches(text) {
  return [...new Set(String(text ?? '').match(NEGATIVE_SIGNAL_REGEX) ?? [])]
}

function getSignalTone(text) {
  const matches = getSignalMatches(text)

  if (matches.length >= 2) {
    return 'critical'
  }

  if (matches.length === 1) {
    return 'warning'
  }

  return 'healthy'
}

function parseExaNewsFeed(rawNews) {
  if (!rawNews) {
    return []
  }

  try {
    const parsed = JSON.parse(rawNews)
    const results = Array.isArray(parsed?.results) ? parsed.results : []

    return results.map((item, index) => {
      const preview = cleanText(item?.text ?? item?.summary ?? item?.title ?? '').slice(0, 220)
      const signals = getSignalMatches(`${item?.title ?? ''} ${preview}`)

      return {
        id: item?.id ?? item?.url ?? `exa-${index}`,
        title: cleanText(item?.title ?? 'Untitled signal'),
        url: item?.url ?? '',
        source: cleanText(item?.author ?? getDomainLabel(item?.url)),
        domain: getDomainLabel(item?.url),
        publishedDate: formatDisplayDate(item?.publishedDate),
        preview,
        signals,
        tone: getSignalTone(`${item?.title ?? ''} ${preview}`),
      }
    })
  } catch {
    return cleanText(rawNews)
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .slice(0, 6)
      .map((block, index) => ({
        id: `exa-raw-${index}`,
        title: block.slice(0, 120),
        url: '',
        source: 'Raw Exa output',
        domain: 'unstructured',
        publishedDate: 'Undated',
        preview: block.slice(0, 220),
        signals: getSignalMatches(block),
        tone: getSignalTone(block),
      }))
  }
}

function extractSection(reportText, sectionTitle) {
  const escaped = sectionTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(
    `(?:^|\\n)#+\\s*[^\\n]*${escaped}[^\\n]*\\n([\\s\\S]*?)(?=\\n#+\\s|$)`,
    'i',
  )

  return cleanText(reportText.match(pattern)?.[1] ?? '')
}

function extractBullets(text) {
  return cleanText(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => cleanText(line.replace(/^[-*]\s+/, '')))
}

function extractInlineValue(text, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = cleanText(text).match(new RegExp(`${escaped}:\\s*(.+)`, 'i'))
  return cleanText(match?.[1] ?? '')
}

function buildRefinedReport(reportText, verdict, exaItems) {
  const rawReport = String(reportText ?? '')
  const cleanedReport = cleanText(rawReport)
  const transparencySection = extractSection(rawReport, 'TRANSPARENCY')
  const strategySection = extractSection(rawReport, 'STRATEGIC ARGUMENTS')
  const redFlagsSection = extractSection(rawReport, 'CRITICAL RED FLAGS SUMMARY')
  const realitySection = extractSection(rawReport, 'REALITY CROSS-CHECK')
  const verdictSection = extractSection(rawReport, 'FINAL STRATEGIC VERDICT')

  const executiveSummary =
    extractInlineValue(verdictSection, 'Executive Summary') ||
    extractInlineValue(cleanedReport, 'Executive Summary') ||
    extractBullets(redFlagsSection)[0] ||
    'No executive summary was produced by the reasoning engine.'

  const transparencyScore =
    extractInlineValue(transparencySection, 'Transparency Score') || 'Not stated'
  const disclosureGaps =
    extractInlineValue(transparencySection, 'Disclosure Gaps') || 'No explicit gaps listed'
  const paradoxes =
    extractInlineValue(realitySection, 'Detected Paradoxes') || 'No paradoxes extracted'
  const legalSignals =
    extractInlineValue(realitySection, 'Legal/Regulatory Signals') ||
    'No explicit legal signals summary found'

  const theses = extractBullets(strategySection).slice(0, 3)
  const redFlags = extractBullets(redFlagsSection).slice(0, 4)
  const topExternalSignal = exaItems.find((item) => item.tone !== 'healthy') ?? exaItems[0]

  return {
    executiveSummary,
    transparencyScore,
    disclosureGaps,
    paradoxes,
    legalSignals,
    theses,
    redFlags,
    topExternalSignal,
    verdict,
  }
}

function clampPosition(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function buildMagicWandExplanation(context) {
  const title = cleanText(context?.label ?? 'Explanation')
  const value = cleanText(context?.value ?? '')
  const detail =
    cleanText(context?.detail) ||
    'This container summarizes one diligence datapoint from the current workspace.'
  const shortenedDetail =
    detail.length > 170 ? `${detail.slice(0, 167).trimEnd()}...` : detail
  const toneNote =
    context?.tone === 'critical'
      ? 'This is a high-priority risk signal.'
      : context?.tone === 'warning'
        ? 'This is a watch item.'
        : 'This is currently a reference datapoint.'

  return {
    title,
    value,
    body: `${shortenedDetail}${shortenedDetail.endsWith('.') ? '' : '.'} ${toneNote}`.trim(),
    tone: context?.tone ?? 'healthy',
  }
}

function resolveMagicWandAnchor(anchor) {
  if (anchor?.clientX != null && anchor?.clientY != null) {
    return { x: anchor.clientX, y: anchor.clientY }
  }

  const bounds = anchor?.bounds ?? anchor

  if (bounds?.left != null) {
    return {
      x: bounds.left + bounds.width / 2,
      y: bounds.top + Math.min(bounds.height / 2, 32),
    }
  }

  if (typeof window !== 'undefined') {
    return {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    }
  }

  return { x: 0, y: 0 }
}

function buildKirkNotifications({
  file,
  verdict,
  committeeMode,
  reviewHorizon,
  exaItems,
  hasCashQualityRisk,
  aiSignalError,
  isMagicWandMode,
}) {
  const notifications = []

  notifications.push(
    file
      ? {
          id: 'kirk-file-ready',
          source: 'Kirk',
          tone: 'info',
          title: 'Evidence file is ready',
          body: `${file.name} is attached and available for extraction, review, and AI follow-up questions.`,
        }
      : {
          id: 'kirk-file-missing',
          source: 'Kirk',
          tone: 'warning',
          title: 'No evidence file attached yet',
          body: 'Upload a PDF or image so Kirk can answer with document-specific context instead of general guidance.',
        },
  )

  if (hasCashQualityRisk) {
    notifications.push({
      id: 'kirk-cash-risk',
      source: 'Kirk',
      tone: 'critical',
      title: 'Cash quality risk detected',
      body: 'Net income is positive while operating cash flow is negative. Ask management to reconcile accrual earnings against collections and working-capital timing.',
    })
  }

  if (exaItems.some((item) => item.tone === 'critical')) {
    notifications.push({
      id: 'kirk-external-critical',
      source: 'Kirk',
      tone: 'critical',
      title: 'External signals need escalation',
      body: 'At least one Exa item is tagged as critical. Review legal, tax, or reputational exposure before pushing the deal forward.',
    })
  } else if (exaItems.some((item) => item.tone === 'warning')) {
    notifications.push({
      id: 'kirk-external-watch',
      source: 'Kirk',
      tone: 'warning',
      title: 'External watchlist items found',
      body: 'Kirk detected warning-level external signals. Validate whether these issues are isolated incidents or systemic risk.',
    })
  }

  notifications.push({
    id: 'kirk-decision-mode',
    source: 'Kirk',
    tone: verdict === 'ABORT' ? 'critical' : verdict === 'WATCH' ? 'warning' : 'info',
    title: `Current review mode: ${committeeMode}`,
    body: `Decision horizon is ${reviewHorizon}. Recommendation currently reads ${formatVerdictLabel(verdict)}.`,
  })

  if (aiSignalError) {
    notifications.push({
      id: 'kirk-ai-partial',
      source: 'Kirk',
      tone: 'warning',
      title: 'AI signal layer is partial',
      body: aiSignalError,
    })
  }

  if (isMagicWandMode) {
    notifications.push({
      id: 'kirk-wand-active',
      source: 'Kirk',
      tone: 'info',
      title: 'Magic wand is active',
      body: 'Hover highlighted containers and click once to see a short inline explanation beside your cursor.',
    })
  }

  return notifications
}

function buildKirkWorkspaceContext({
  entity,
  verdict,
  committeeMode,
  reviewHorizon,
  financials,
  exaItems,
  reportText,
  refinedReport,
  aiSignal,
  currentRatio,
  debtToEquity,
  netProfitMargin,
}) {
  const signalSummary = exaItems
    .slice(0, 4)
    .map((item) => `${item.tone}: ${item.title} (${item.domain})`)
    .join(' | ')

  return [
    `Entity: ${entity || 'Pending identification'}`,
    `Recommendation: ${formatVerdictLabel(verdict)}`,
    `Review forum: ${committeeMode}`,
    `Decision horizon: ${reviewHorizon}`,
    `Financials: ${JSON.stringify(financials)}`,
    `Ratios: current ratio ${formatMetric(currentRatio)}, debt-to-equity ${formatMetric(debtToEquity)}, net profit margin ${formatMetric(netProfitMargin, '%')}`,
    `Executive summary: ${refinedReport.executiveSummary}`,
    `Disclosure gaps: ${refinedReport.disclosureGaps}`,
    `Red flags: ${refinedReport.redFlags.join('; ') || 'None listed'}`,
    `Strategic arguments: ${refinedReport.theses.join('; ') || 'None listed'}`,
    `External signals: ${signalSummary || 'No external items available'}`,
    `AI signal summary: ${aiSignal ? JSON.stringify(aiSignal.summary) : 'Not available'}`,
    `Report excerpt: ${cleanText(reportText).slice(0, 1600) || 'No report text yet.'}`,
  ].join('\n')
}

function buildLocalKirkResponse({
  question,
  selectedContext,
  verdict,
  refinedReport,
  hasCashQualityRisk,
  exaItems,
}) {
  if (selectedContext) {
    const toneNote =
      selectedContext.tone === 'critical'
        ? 'This sits in a high-risk zone and should be validated before moving the deal forward.'
        : selectedContext.tone === 'warning'
          ? 'This is a watch item rather than a clean pass, so it deserves management follow-up.'
          : 'This currently reads as stable, but it still needs source validation.'

    const whyItMatters =
      selectedContext.category === 'ledger'
        ? 'Because it comes directly from the extracted ledger, the main question is whether the source statement and the parsing are both reliable.'
        : selectedContext.category === 'news'
          ? 'Because it comes from external reporting, the main question is whether it changes legal, tax, or reputational downside.'
          : 'Because it appears in a decision-facing card, it directly influences how the deal team interprets risk.'

    return `${selectedContext.label}: ${selectedContext.value || 'No explicit value shown'}. ${
      selectedContext.detail || 'No additional detail was attached to this cell.'
    } ${whyItMatters} ${toneNote} Suggested next step: ${
      selectedContext.followUp ||
      'ask management for supporting evidence and reconcile this point against the raw source document.'
    }`
  }

  const lowerQuestion = String(question ?? '').toLowerCase()

  if (lowerQuestion.includes('recommend') || lowerQuestion.includes('investment')) {
    return `Current recommendation is ${formatVerdictLabel(verdict)}. Kirk would anchor on this summary: ${refinedReport.executiveSummary} Next step: pressure-test the decision against the red-flag list and any unresolved external signals before circulating an IC pack.`
  }

  if (lowerQuestion.includes('management') || lowerQuestion.includes('ask')) {
    return refinedReport.redFlags.length
      ? `The best management questions should focus on the current red flags: ${refinedReport.redFlags.join(
          '; ',
        )}. Start with evidence requests, timeline reconciliation, and whether the issue is one-off or structural.`
      : 'Kirk would ask management to walk through the revenue-to-cash bridge, debt covenants, off-balance-sheet exposure, and any outstanding legal or tax matters.'
  }

  if (hasCashQualityRisk) {
    return 'Kirk sees a cash quality mismatch: earnings are positive but operating cash flow is negative. That usually means collections, working capital, revenue recognition timing, or expense capitalization need a second pass.'
  }

  if (exaItems.length) {
    return `Top external signal right now: ${exaItems[0].title}. Kirk would compare that item against the internal memo and decide whether it is noise, unresolved litigation, or a reputational blocker.`
  }

  return `Kirk's current read: ${refinedReport.executiveSummary} If you want a sharper answer, ask about investment stance, management questions, external risk, or use the magic wand on a specific data cell.`
}

async function requestKirkAssistant({
  question,
  selectedContext,
  workspaceContext,
  fallbackContext,
}) {
  if (!OPENAI_API_KEY) {
    return buildLocalKirkResponse({
      question,
      selectedContext,
      ...fallbackContext,
    })
  }

  const selectedContextText = selectedContext
    ? JSON.stringify(selectedContext, null, 2)
    : 'No specific cell selected.'

  const body = {
    model: OPENAI_MODEL,
    input: [
      {
        role: 'system',
        content: [
          {
            type: 'input_text',
            text:
              'You are Kirk, an embedded AI diligence copilot inside Clarif.ai. Answer like a sharp M&A associate support tool: concise, analytical, and decision-oriented. Use only the supplied workspace context. If a cell was selected through magic wand mode, explain what it is, why it matters, and suggest one next diligence action. Avoid hype and avoid repeating the entire context.',
          },
        ],
      },
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: `Workspace context:\n${workspaceContext}\n\nSelected cell context:\n${selectedContextText}\n\nUser question:\n${question}`,
          },
        ],
      },
    ],
  }

  const response = await fetch(OPENAI_RESPONSES_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const payload = await readWorkflowResponse(response)

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ??
        payload?.message ??
        payload?.rawText?.slice(0, 400) ??
        `Kirk chat failed with HTTP ${response.status}.`,
    )
  }

  const text = cleanText(extractResponseText(payload))
  return text || buildLocalKirkResponse({ question, selectedContext, ...fallbackContext })
}

async function readWorkflowResponse(response) {
  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('application/json')) {
    return response.json()
  }

  const rawText = await response.text()

  try {
    return JSON.parse(rawText)
  } catch {
    return {
      rawText,
    }
  }
}

async function uploadOpenAIFile(file) {
  const formData = new FormData()
  formData.append('purpose', 'user_data')
  formData.append('file', file)

  const response = await fetch(OPENAI_FILES_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: formData,
  })

  const payload = await readWorkflowResponse(response)

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ??
        payload?.message ??
        payload?.rawText?.slice(0, 400) ??
        `OpenAI file upload failed with HTTP ${response.status}.`,
    )
  }

  return payload
}

async function requestOpenAISignal(fileId) {
  const body = {
    model: OPENAI_MODEL,
    input: [
      {
        role: 'user',
        content: [
          {
            type: 'input_file',
            file_id: fileId,
          },
          {
            type: 'input_text',
            text:
              'You are generating a compact fintech diligence layer for a skeptical M&A associate. Read the uploaded PDF and produce conservative, clearly heuristic chart data. Do not pretend inferred scores are audited financial facts. Return only the requested JSON schema. Use 0-100 scores where higher means stronger or more intense, depending on label. Scenario probabilities must sum to 100. Findings and diligence questions must be short, crisp, and boardroom-ready.',
          },
        ],
      },
    ],
    text: {
      format: {
        type: 'json_schema',
        name: 'forensic_signal_layer',
        strict: true,
        schema: AI_SIGNAL_SCHEMA,
      },
    },
  }

  const response = await fetch(OPENAI_RESPONSES_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const payload = await readWorkflowResponse(response)

  if (!response.ok) {
    throw new Error(
      payload?.error?.message ??
        payload?.message ??
        payload?.rawText?.slice(0, 400) ??
        `OpenAI enrichment failed with HTTP ${response.status}.`,
    )
  }

  const rawText = extractResponseText(payload)
  return normalizeAiSignal(JSON.parse(rawText))
}

async function uploadWorkflowFile(file) {
  const formData = new FormData()
  formData.append('user', 'clarif_user')
  formData.append('file', file)

  const response = await fetch(DIFY_UPLOAD_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${DIFY_API_KEY}`,
    },
    body: formData,
  })

  const payload = await readWorkflowResponse(response)

  if (!response.ok) {
    throw new Error(
      payload?.message ??
        payload?.error ??
        payload?.rawText?.slice(0, 400) ??
        `File upload failed with HTTP ${response.status}.`,
    )
  }

  return payload
}

function normalizeFinancialPayload(rawFinancialData) {
  if (!rawFinancialData) {
    throw new Error('No financial payload was returned by the workflow.')
  }

  const parsed =
    typeof rawFinancialData === 'string'
      ? JSON.parse(rawFinancialData)
      : rawFinancialData

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Financial payload is not a valid object.')
  }

  return Object.keys(EMPTY_FINANCIALS).reduce((accumulator, key) => {
    const numericValue = Number(parsed[key] ?? 0)

    if (!Number.isFinite(numericValue)) {
      throw new Error(`Financial field "${key}" is not numeric.`)
    }

    accumulator[key] = numericValue
    return accumulator
  }, {})
}

function getFinancialSnapshot(rawFinancialData) {
  try {
    return normalizeFinancialPayload(rawFinancialData)
  } catch {
    return EMPTY_FINANCIALS
  }
}

function extractVerdict(reportText) {
  const matches = [...String(reportText ?? '').matchAll(/\b(INVEST|WATCH|ABORT)\b/gi)]
  return matches.length ? matches.at(-1)[1].toUpperCase() : 'UNDER REVIEW'
}

function formatMetric(value, suffix = '') {
  if (!Number.isFinite(value)) {
    return '--'
  }

  return `${FORMATTER.format(value)}${suffix}`
}

function formatCurrency(value) {
  if (!Number.isFinite(value)) {
    return '--'
  }

  return CURRENCY_FORMATTER.format(value)
}

function getToneClasses(tone) {
  if (tone === 'critical') {
    return {
      text: 'text-[#B42318]',
      border: 'border-[#F0C9C6]',
      glow: '',
      fill: 'bg-[#B42318]',
      badge: 'bg-[#FFF1F0] text-[#B42318]',
    }
  }

  if (tone === 'warning') {
    return {
      text: 'text-[#A15C07]',
      border: 'border-[#F1DFB8]',
      glow: '',
      fill: 'bg-[#A15C07]',
      badge: 'bg-[#FFF8E8] text-[#A15C07]',
    }
  }

  return {
    text: 'text-[#0B6E4F]',
    border: 'border-[#CDEBDD]',
    glow: '',
    fill: 'bg-[#0B6E4F]',
    badge: 'bg-[#EAF7F0] text-[#0B6E4F]',
  }
}

function getVerdictTone(verdict) {
  if (verdict === 'ABORT') {
    return 'critical'
  }

  if (verdict === 'WATCH') {
    return 'warning'
  }

  return verdict === 'INVEST' ? 'healthy' : 'warning'
}

function formatToneLabel(tone) {
  if (!tone) {
    return 'Unknown'
  }

  return tone.charAt(0).toUpperCase() + tone.slice(1)
}

function formatVerdictLabel(verdict) {
  if (verdict === 'UNDER REVIEW') {
    return 'Under review'
  }

  if (!verdict) {
    return 'Pending'
  }

  return verdict.charAt(0) + verdict.slice(1).toLowerCase()
}

function getFileExtension(name) {
  const parts = String(name ?? '').split('.')
  return parts.length > 1 ? parts.at(-1).toLowerCase() : ''
}

function formatFileSize(size) {
  if (!Number.isFinite(size) || size <= 0) {
    return '0 KB'
  }

  if (size >= 1024 * 1024) {
    return `${FORMATTER.format(size / 1024 / 1024)} MB`
  }

  return `${FORMATTER.format(size / 1024)} KB`
}

function getFileTypeMeta(file) {
  const extension = getFileExtension(file?.name)

  if (file?.type === 'application/pdf' || extension === 'pdf') {
    return {
      label: 'pdf',
      icon: FileText,
      badgeClass: 'bg-[#FFF1F0] text-[#B42318]',
    }
  }

  if (String(file?.type ?? '').startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(extension)) {
    return {
      label: extension || 'img',
      icon: ImageIcon,
      badgeClass: 'bg-[#EEF4FF] text-[#173F8A]',
    }
  }

  return {
    label: extension || 'file',
    icon: FileText,
    badgeClass: 'bg-[#F2F6FC] text-[#5F6F8C]',
  }
}

function MetricCard({ label, value, detail, tone, gaugeValue, inspectable }) {
  const toneClasses = getToneClasses(tone)

  return (
    <InspectableFrame
      as="article"
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className={`glass-panel motion-surface motion-curve-hover border p-4 ${toneClasses.border} bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(244,248,255,0.88))]`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[#60708C]">{label}</span>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${toneClasses.badge}`}
        >
          {formatToneLabel(tone)}
        </span>
      </div>
      <div className={`mt-3 font-mono text-[28px] font-extrabold ${toneClasses.text}`}>
        {value}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F4F7FE]">
        <div
          className={`motion-progress h-full rounded-full ${toneClasses.fill}`}
          style={{ width: `${Math.max(6, Math.min(100, gaugeValue))}%` }}
        />
      </div>
      <p className="mt-3 text-[12px] leading-5 text-[#60708C]">{detail}</p>
    </InspectableFrame>
  )
}

function DataPoint({ label, value, accent = 'text-[#102A56]', inspectable }) {
  return (
    <InspectableFrame
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className="motion-surface motion-curve-hover rounded-[16px] border border-[#DCE6F4] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] px-3 py-3 shadow-[0px_8px_24px_rgba(17,34,68,0.06)]"
    >
      <p className="text-[12px] font-semibold text-[#60708C]">{label}</p>
      <p className={`mt-1.5 font-mono text-[15px] font-extrabold ${accent}`}>{value}</p>
    </InspectableFrame>
  )
}

function SidebarSection({ icon, title, subtitle, isOpen, onToggle, children }) {
  const SectionIcon = icon

  return (
    <div className="glass-panel motion-surface motion-curve-hover border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F6F9FF)] p-3">
      <button
        type="button"
        onClick={onToggle}
        className="motion-pill flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-[12px] bg-[#ECF2FF] p-2.5 text-[#173F8A] shadow-[inset_0_0_0_1px_rgba(23,63,138,0.08)]">
            <SectionIcon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#183B68]">{title}</p>
            <p className="mt-1 text-xs text-[#60708C]">{subtitle}</p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#60708C] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isOpen ? 'rotate-0' : '-rotate-90'}`}
        />
      </button>
      <div
        className={`grid ${
          isOpen
            ? 'mt-3 grid-rows-[1fr] border-t border-[#E5ECF7] pt-3 opacity-100'
            : 'grid-rows-[0fr] border-t border-transparent pt-0 opacity-0'
        }`}
        style={{
          transition:
            'grid-template-rows 320ms var(--curve-soft), opacity 240ms var(--curve-soft), margin 240ms var(--curve-soft), padding 240ms var(--curve-soft), border-color 240ms var(--curve-soft)',
        }}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  )
}

function WorkspaceNavItem({ icon, label, meta, active = false }) {
  const Icon = icon

  return (
    <button
      type="button"
      className={`relative flex w-full items-center justify-between rounded-[14px] border px-3 py-3 text-left transition ${
        active
          ? 'border-[#C9D8FA] bg-[#EEF4FF] text-[#102A56] shadow-[0px_8px_20px_rgba(23,63,138,0.08)]'
          : 'border-[#DCE6F4] bg-white text-[#183B68] hover:bg-[#F7FAFF]'
      } motion-pill`}
    >
      {active ? <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-[#173F8A]" /> : null}
      <div className="flex items-center gap-3">
        <div className={`rounded-[10px] p-2 ${active ? 'bg-[#DCE8FF] text-[#173F8A]' : 'bg-[#F3F7FD] text-[#60708C]'}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[11px] font-semibold">{label}</p>
          <p className="mt-1 text-[11px] text-[#60708C]">{meta}</p>
        </div>
      </div>
      <ChevronRight className={`h-4 w-4 ${active ? 'text-[#173F8A]' : 'text-[#60708C]'}`} />
    </button>
  )
}

function ControlLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#E7EDF8] py-2 last:border-b-0 last:pb-0">
      <span className="text-[11px] font-semibold text-[#60708C]">{label}</span>
      <span className="text-[11px] font-semibold text-[#183B68]">{value}</span>
    </div>
  )
}

function TeamLine({ role, owner, tag }) {
  return (
    <div className="motion-surface motion-curve-hover rounded-[16px] border border-[#DCE6F4] bg-[linear-gradient(180deg,#FFFFFF,#F8FBFF)] px-3 py-3 shadow-[0px_8px_24px_rgba(17,34,68,0.06)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-[#60708C]">{role}</p>
        <span className="rounded-full bg-[#F0F5FD] px-2 py-1 text-[10px] font-medium text-[#5F6F8C]">
          {tag}
        </span>
      </div>
      <p className="mt-2 text-[12px] font-semibold text-[#183B68]">{owner}</p>
    </div>
  )
}

function FileStatusCard({ file, isAnalyzing, compact = false }) {
  if (!file) {
    return (
      <div className="motion-surface motion-curve-hover rounded-[18px] border border-dashed border-[#C8D6EA] bg-[#F7FAFF] p-4">
        <p className="text-sm font-semibold text-[#183B68]">No evidence attached</p>
        <p className="mt-1 text-xs leading-5 text-[#60708C]">
          Accepted formats: PDF and image files. Add one source document to unlock the
          extraction pipeline.
        </p>
      </div>
    )
  }

  const { icon: Icon, label, badgeClass } = getFileTypeMeta(file)

  return (
    <div className={`motion-surface motion-curve-hover rounded-[18px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F5F8FF)] ${compact ? 'p-3.5' : 'p-4'} shadow-[0px_10px_26px_rgba(17,34,68,0.06)]`}>
      <div className={`flex ${compact ? 'items-center' : 'items-start'} gap-3`}>
        <div className={`rounded-[14px] p-3 ${badgeClass}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>
              {label}
            </span>
            <span className="text-xs text-[#60708C]">{formatFileSize(file.size)}</span>
          </div>
          <p className={`${compact ? 'mt-1.5' : 'mt-2'} truncate text-sm font-semibold text-[#183B68]`}>
            {file.name}
          </p>
          <p className={`mt-1 text-xs leading-5 text-[#60708C] ${compact ? 'max-w-sm' : ''}`}>
            {isAnalyzing
              ? 'Extraction in progress. The source file is being processed by the workflow.'
              : 'Source file attached and ready for extraction.'}
          </p>
        </div>
      </div>
    </div>
  )
}

function NewsCard({ item, inspectable }) {
  const toneClasses = getToneClasses(item.tone)

  return (
    <InspectableFrame
      as="article"
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className={`motion-surface motion-curve-hover rounded-[16px] border bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)] ${toneClasses.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EEF4FF] px-2 py-1 text-[10px] font-medium text-[#5F6F8C]">
              {item.domain}
            </span>
            <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${toneClasses.badge}`}>
              {formatToneLabel(item.tone)}
            </span>
          </div>
          <h3 className="mt-2 text-[14px] font-bold leading-5 text-[#183B68]">
            {item.title}
          </h3>
        </div>
        {item.url ? (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="motion-pill rounded-full border border-[#DCE6F4] p-2 text-[#60708C] transition hover:border-[#C9D8FA] hover:text-[#173F8A]"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : null}
      </div>

      <p className="mt-2 text-[12px] leading-5 text-[#60708C]">
        {item.preview || 'No excerpt available from Exa output.'}
      </p>

      {item.signals.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.signals.map((signal) => (
            <span
              key={`${item.id}-${signal}`}
              className="rounded-full bg-[#FFF1F0] px-2 py-1 text-[10px] font-semibold text-[#B42318]"
            >
              {signal}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between border-t border-[#E7EDF8] pt-3 text-[10px] text-[#60708C]">
        <span>{item.source}</span>
        <span>{item.publishedDate}</span>
      </div>
    </InspectableFrame>
  )
}

function RefinedInsightCard({ icon: Icon, eyebrow, title, body, tone = 'healthy', inspectable }) {
  const toneClasses = getToneClasses(tone)

  return (
    <InspectableFrame
      active={inspectable?.active}
      onInspect={inspectable?.onInspect}
      context={inspectable?.context}
      className={`motion-surface motion-curve-hover rounded-[16px] border bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)] ${toneClasses.border}`}
    >
      <div className="flex items-center gap-3">
        <div className={`rounded-[12px] p-3 ${toneClasses.badge}`}>
          {Icon ? <Icon className="h-5 w-5" /> : null}
        </div>
        <div>
          <p className="text-[11px] font-medium text-[#60708C]">{eyebrow}</p>
          <h3 className="mt-1 text-[14px] font-bold text-[#183B68]">{title}</h3>
        </div>
      </div>
      <p className="mt-3 text-[12px] leading-5 text-[#60708C]">{body}</p>
    </InspectableFrame>
  )
}

function PipelineStep({ step, elapsed, isAnalyzing, layout = 'vertical', index = 0 }) {
  const completed = elapsed >= step.end
  const active = isAnalyzing && elapsed >= step.start && elapsed < step.end
  const horizontal = layout === 'horizontal'
  const stepState = completed ? 'Completed' : active ? 'Running' : 'Queued'
  const stateClass = completed
    ? 'border-[#CDEBDD] bg-[#F3FBF7]'
    : active
      ? 'border-[#C9D8FA] bg-[#EEF4FF]'
      : 'border-[#DCE6F4] bg-white'

  return (
    <div
      className={`rounded-[16px] border px-3 py-3 shadow-[0px_10px_24px_rgba(17,34,68,0.06)] ${stateClass} ${
        horizontal ? 'motion-surface motion-curve-hover flex h-full flex-col justify-between gap-3' : 'motion-surface motion-curve-hover flex items-start gap-3'
      }`}
    >
      <div className={`${horizontal ? 'flex items-start justify-between gap-3' : 'mt-0.5 shrink-0'}`}>
        {completed ? (
          <CheckCircle2 className="h-4 w-4 text-[#0B6E4F]" />
        ) : active ? (
          <LoaderCircle className="h-4 w-4 animate-spin text-[#173F8A]" />
        ) : (
          <Circle className="h-4 w-4 text-[#60708C]" />
        )}
      </div>
      <div className={horizontal ? '' : ''}>
        {horizontal ? (
          <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-[#F2F6FC] px-2 py-1 font-mono text-[10px] text-[#5F6F8C]">
          Step {index + 1}
        </span>
        <span className="text-[10px] font-medium text-[#60708C]">{stepState}</span>
          </div>
        ) : (
          <div className="font-mono text-[11px] text-[#173A63]">
            [{completed ? 'x' : active ? '...' : ' '}]
          </div>
        )}
        <p className={`text-[12px] leading-5 text-[#5F6F8C] ${horizontal ? 'mt-3' : 'mt-1'}`}>
          {step.label}
        </p>
      </div>
    </div>
  )
}

function SystemExceptionModal({ exception, onClose }) {
  if (!exception) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24408e]/10 p-4 backdrop-blur-sm">
      <div className="motion-panel max-w-xl rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-6 shadow-[0px_24px_60px_rgba(17,34,68,0.12)]">
        <div className="flex items-start gap-4">
          <div className="rounded-[12px] bg-[#FFF1F0] p-3 text-[#B42318]">
            <AlertTriangle className="h-6 w-6" />
          </div>
        <div className="flex-1">
            <p className="text-sm font-semibold text-[#B42318]">System exception</p>
            <h2 className="mt-2 text-2xl font-semibold text-[#183B68]">
              {exception.title}
            </h2>
            <p className="mt-3 text-[13px] leading-6 text-[#60708C]">
              {exception.message}
            </p>
            {exception.context ? (
              <pre className="mt-4 overflow-x-auto rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] p-4 font-mono text-[11px] text-[#183B68]">
                {exception.context}
              </pre>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="motion-pill mt-6 inline-flex items-center rounded-full bg-[#173F8A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#12336F]"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MagicWandOverlay({ insight }) {
  if (!insight) {
    return null
  }

  const toneClasses = getToneClasses(insight.tone)

  return (
    <div
      className="pointer-events-none fixed z-[92] w-[min(320px,calc(100vw-1.5rem))]"
      style={{ left: insight.left, top: insight.top }}
    >
      <div
        className={`motion-pop relative rounded-[18px] border bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] px-3.5 py-3 shadow-[0px_20px_48px_rgba(17,34,68,0.18)] ${toneClasses.border}`}
      >
        <div className="flex items-start gap-2.5">
          <div className={`mt-1 h-2.5 w-2.5 rounded-full ${toneClasses.fill}`} />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#60708C]">Magic wand</p>
            <p className="mt-1 text-sm font-semibold text-[#183B68]">{insight.title}</p>
            {insight.value ? (
              <p className="mt-1 font-mono text-[11px] text-[#173F8A]">{insight.value}</p>
            ) : null}
            <p className="mt-2 text-[12px] leading-5 text-[#60708C]">{insight.body}</p>
          </div>
        </div>
        <div className="absolute -bottom-1.5 left-5 h-3 w-3 rotate-45 border-b border-r border-[#D8E2F0] bg-white" />
      </div>
    </div>
  )
}

function App() {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [sidebarSections, setSidebarSections] = useState({
    workspace: true,
    controls: true,
    team: false,
  })
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [entity, setEntity] = useState('')
  const [financialDataRaw, setFinancialDataRaw] = useState('')
  const [exaNews, setExaNews] = useState('')
  const [reportText, setReportText] = useState('')
  const [aiSignal, setAiSignal] = useState(null)
  const [aiSignalError, setAiSignalError] = useState('')
  const [systemException, setSystemException] = useState(null)
  const [kirkPanelMode, setKirkPanelMode] = useState(null)
  const [kirkInput, setKirkInput] = useState('')
  const [kirkMessages, setKirkMessages] = useState([
    {
      id: 'kirk-welcome',
      role: 'assistant',
      content:
        'Kirk is online. Ask about the target, external signals, recommendation logic, or activate the magic wand to inspect any highlighted data cell inline.',
    },
  ])
  const [isKirkLoading, setIsKirkLoading] = useState(false)
  const [isMagicWandMode, setIsMagicWandMode] = useState(false)
  const [magicWandInsight, setMagicWandInsight] = useState(null)
  const magicWandTimeoutRef = useRef(null)

  useEffect(() => {
    if (!isAnalyzing) {
      setElapsedSeconds(0)
      return undefined
    }

    const intervalId = window.setInterval(() => {
      setElapsedSeconds((current) => current + 1)
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [isAnalyzing])

  useEffect(
    () => () => {
      if (magicWandTimeoutRef.current) {
        window.clearTimeout(magicWandTimeoutRef.current)
      }
    },
    [],
  )

  const financials = getFinancialSnapshot(financialDataRaw)
  const verdict = extractVerdict(reportText)
  const verdictTone = getVerdictTone(verdict)
  const verdictClasses = getToneClasses(verdictTone)

  const currentRatio =
    financials.current_liabilities === 0
      ? Number.POSITIVE_INFINITY
      : financials.current_assets / financials.current_liabilities
  const debtToEquity =
    financials.total_equity === 0
      ? Number.POSITIVE_INFINITY
      : financials.total_debt / financials.total_equity
  const netProfitMargin =
    financials.total_equity === 0
      ? 0
      : (financials.net_income / financials.total_equity) * 100

  const hasCashQualityRisk =
    financials.net_income > 0 && financials.operating_cash_flow < 0

  const internalRows = Object.entries(financials)
  const exaItems = parseExaNewsFeed(exaNews)
  const refinedReport = buildRefinedReport(reportText, verdict, exaItems)
  const riskSignalsCount = exaItems.reduce((count, item) => count + item.signals.length, 0)
  const externalRiskTone = exaItems.some((item) => item.tone === 'critical')
    ? 'critical'
    : exaItems.some((item) => item.tone === 'warning')
      ? 'warning'
      : 'healthy'
  const committeeMode =
    verdict === 'ABORT' ? 'Escalated Review' : verdict === 'WATCH' ? 'Risk Committee' : 'IC Ready'
  const reviewHorizon =
    externalRiskTone === 'critical' ? 'Immediate' : externalRiskTone === 'warning' ? 'This week' : 'Standard'
  const workspaceTitle = entity || 'Target company pending'
  const hasSelectedFile = Boolean(file)
  const fileTypeMeta = getFileTypeMeta(file)
  const kirkNotifications = buildKirkNotifications({
    file,
    verdict,
    committeeMode,
    reviewHorizon,
    exaItems,
    hasCashQualityRisk,
    aiSignalError,
    isMagicWandMode,
  })

  function toggleKirkPanel(mode) {
    setKirkPanelMode((current) => (current === mode ? null : mode))
  }

  function clearMagicWandInsight() {
    if (magicWandTimeoutRef.current) {
      window.clearTimeout(magicWandTimeoutRef.current)
      magicWandTimeoutRef.current = null
    }

    setMagicWandInsight(null)
  }

  function toggleMagicWandMode() {
    const next = !isMagicWandMode
    setIsMagicWandMode(next)
    clearMagicWandInsight()

    if (next) {
      setKirkPanelMode(null)
    }
  }

  function appendKirkMessage(message) {
    setKirkMessages((current) => [...current, message])
  }

  async function askKirk(question, selectedContext = null) {
    const trimmedQuestion = cleanText(question)

    if (!trimmedQuestion || isKirkLoading) {
      return
    }

    const nextUserMessage = {
      id: `kirk-user-${Date.now()}`,
      role: 'user',
      content: trimmedQuestion,
    }

    appendKirkMessage(nextUserMessage)
    setIsKirkLoading(true)
    setKirkInput('')
    setKirkPanelMode('chat')

    try {
      const responseText = await requestKirkAssistant({
        question: trimmedQuestion,
        selectedContext,
        workspaceContext: buildKirkWorkspaceContext({
          entity,
          verdict,
          committeeMode,
          reviewHorizon,
          financials,
          exaItems,
          reportText,
          refinedReport,
          aiSignal,
          currentRatio,
          debtToEquity,
          netProfitMargin,
        }),
        fallbackContext: {
          verdict,
          refinedReport,
          hasCashQualityRisk,
          exaItems,
        },
      })

      appendKirkMessage({
        id: `kirk-assistant-${Date.now()}`,
        role: 'assistant',
        content: responseText,
      })
    } catch {
      appendKirkMessage({
        id: `kirk-fallback-${Date.now()}`,
        role: 'assistant',
        content: buildLocalKirkResponse({
          question: trimmedQuestion,
          selectedContext,
          verdict,
          refinedReport,
          hasCashQualityRisk,
          exaItems,
        }),
      })
    } finally {
      setIsKirkLoading(false)
    }
  }

  function handleInspectSelection(context, anchor = null) {
    if (!isMagicWandMode) {
      return
    }

    const explanation = buildMagicWandExplanation(context)
    const point = resolveMagicWandAnchor(anchor)
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 320
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 140
    const overlayWidth = Math.min(320, Math.max(240, viewportWidth - 24))
    const overlayHeight = 140
    const preferredTop = point.y - overlayHeight
    const fallbackTop = point.y + 18

    setMagicWandInsight({
      ...explanation,
      left: clampPosition(point.x + 18, 12, viewportWidth - overlayWidth - 12),
      top: clampPosition(
        preferredTop < 16 ? fallbackTop : preferredTop,
        12,
        viewportHeight - overlayHeight - 12,
      ),
    })

    if (magicWandTimeoutRef.current) {
      window.clearTimeout(magicWandTimeoutRef.current)
    }

    magicWandTimeoutRef.current = window.setTimeout(() => {
      setMagicWandInsight(null)
      magicWandTimeoutRef.current = null
    }, 4200)
  }

  function buildInspectable(context) {
    return {
      active: isMagicWandMode,
      onInspect: handleInspectSelection,
      context,
    }
  }

  function toggleSidebarSection(section) {
    setSidebarSections((current) => ({
      ...current,
      [section]: !current[section],
    }))
  }

  async function runForensicAudit() {
    if (!file) {
      setSystemException({
        title: 'No source file attached',
        message:
          'Attach a PDF or image before executing the forensic audit. The workflow needs a source file before it can upload and run the extraction steps.',
      })
      return
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setSystemException({
        title: 'Source file exceeds upload limit',
        message:
          'The selected file is larger than the current 15 MB Dify workflow upload limit. Compress the PDF or split it before retrying.',
        context: `${(file.size / 1024 / 1024).toFixed(2)} MB selected`,
      })
      return
    }

    if (!DIFY_API_KEY) {
      setSystemException({
        title: 'Workflow credential missing',
        message:
          'VITE_DIFY_API_KEY is not configured. Add the Dify app token before attempting another run.',
      })
      return
    }

    setSystemException(null)
    setAiSignal(null)
    setAiSignalError('')
    setIsAnalyzing(true)

    try {
      const difyAudit = (async () => {
        const uploadedFile = await uploadWorkflowFile(file)
        const requestBody = {
          inputs: {
            [DIFY_FILE_INPUT_KEY]: {
              type: 'document',
              transfer_method: 'local_file',
              upload_file_id: uploadedFile.id,
            },
          },
          response_mode: 'blocking',
          user: 'clarif_user',
        }

        const response = await fetch(DIFY_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${DIFY_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        })

        const payload = await readWorkflowResponse(response)

        if (!response.ok) {
          throw new Error(
            payload?.message ??
              payload?.error ??
              payload?.rawText?.slice(0, 400) ??
              `The forensic workflow returned HTTP ${response.status}.`,
          )
        }

        const outputs = payload?.data?.outputs ?? {}
        const nextEntity = outputs.entity ?? ''
        const nextFinancialDataRaw = outputs.financial_data ?? ''
        const nextExaNews = outputs.exa_news ?? ''
        const nextReportText = outputs.text ?? ''

        try {
          normalizeFinancialPayload(nextFinancialDataRaw)
        } catch (error) {
          setSystemException({
            title: 'Financial data normalization failed',
            message:
              'The workflow completed, but the financial JSON could not be parsed cleanly. Metric cards and charts are using a fallback dataset.',
            context: String(error.message ?? error),
          })
        }

        startTransition(() => {
          setEntity(nextEntity)
          setFinancialDataRaw(nextFinancialDataRaw)
          setExaNews(nextExaNews)
          setReportText(nextReportText)
        })
      })()

      const openAiEnrichment = OPENAI_API_KEY
        ? (async () => {
            try {
              const uploadedFile = await uploadOpenAIFile(file)
              const signal = await requestOpenAISignal(uploadedFile.id)
              setAiSignal(signal)
            } catch (error) {
              setAiSignalError(String(error.message ?? error))
            }
          })()
        : Promise.resolve(
            setAiSignalError(
              'AI signal layer is disabled because VITE_OPENAI_API_KEY is missing.',
            ),
          )

      const [difyResult] = await Promise.allSettled([difyAudit, openAiEnrichment])

      if (difyResult.status === 'rejected') {
        throw difyResult.reason
      }
    } catch (error) {
      setSystemException({
        title: 'Forensic audit request failed',
        message:
          'Clarif.ai could not complete the workflow call. Review the endpoint configuration, token, or remote service availability and retry.',
        context: String(error.message ?? error),
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleFileSelection(selectedFile) {
    if (!selectedFile) {
      return
    }

    setFile(selectedFile)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    handleFileSelection(event.dataTransfer.files?.[0] ?? null)
  }

  const markdown = reportText?.trim()
    ? reportText
    : '## Executive Report Pending\n\nUpload a target-company document and run the forensic audit to generate the full markdown report.'

  return (
    <>
      <main className={`min-h-screen bg-[#EFF4FB] text-[#183B68] ${isMagicWandMode ? 'cursor-crosshair' : ''}`}>
        <div className="motion-shell mx-auto max-w-[1720px] px-3 py-4 sm:px-4 lg:px-5">
          <header className="motion-slide-up relative mb-5 overflow-hidden rounded-[20px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F8FAFF)] px-4 py-3 shadow-[0px_12px_28px_rgba(17,34,68,0.05)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#173F8A]/30 to-transparent" />
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-[16px] border border-[#D8E2F0] bg-white px-2.5 py-2 shadow-[0px_8px_18px_rgba(17,34,68,0.04)]">
                  <img
                    src="/clarif-logo.png"
                    alt="Clarif.ai"
                    className="h-8 w-fit object-contain md:h-9"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg font-semibold tracking-tight text-[#102A56]">
                      Forensic diligence workspace
                    </h1>
                    <span className="motion-pill inline-flex items-center gap-2 rounded-full bg-[#173F8A] px-2.5 py-1 text-[11px] font-semibold text-white">
                      <span className="motion-pulse-blue h-1.5 w-1.5 rounded-full bg-[#72E0B8]" />
                      Live
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-[#60708C]">
                    AI financial due diligence copilot
                  </p>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Workspace',
                    value: workspaceTitle,
                    detail: 'The active workspace label usually maps to the current target or diligence file under review.',
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
                >
                  <p className="text-[11px] font-medium text-[#60708C]">Workspace</p>
                  <p className="mt-1 truncate text-[12px] font-semibold text-[#183B68]">{workspaceTitle}</p>
                </InspectableFrame>
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Entity',
                    value: entity || 'Pending',
                    detail: 'The detected legal or operating entity name extracted from the uploaded source.',
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
                >
                  <p className="text-[11px] font-medium text-[#60708C]">Entity</p>
                  <p className="mt-1 truncate text-[12px] font-semibold text-[#183B68]">
                    {entity || 'Pending'}
                  </p>
                </InspectableFrame>
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Evidence',
                    value: hasSelectedFile ? `${fileTypeMeta.label} attached` : 'Awaiting file',
                    detail: 'Shows whether the current workspace already has a source document attached for extraction and chat grounding.',
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
                >
                  <p className="text-[11px] font-medium text-[#60708C]">Evidence</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#183B68]">
                    {hasSelectedFile ? `${fileTypeMeta.label} attached` : 'Awaiting file'}
                  </p>
                </InspectableFrame>
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Role',
                    value: 'Senior Associate',
                    detail: 'The active user role shapes how Kirk frames recommendations and follow-up actions.',
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
                >
                  <p className="text-[11px] font-medium text-[#60708C]">Role</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#183B68]">Senior Associate</p>
                </InspectableFrame>
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Forum',
                    value: committeeMode,
                    detail: 'The review forum indicates whether the workspace is in watch mode, escalated review, or investment-committee ready mode.',
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2"
                >
                  <p className="text-[11px] font-medium text-[#60708C]">Forum</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#183B68]">{committeeMode}</p>
                </InspectableFrame>
                <InspectableFrame
                  active={isMagicWandMode}
                  onInspect={handleInspectSelection}
                  context={{
                    category: 'header',
                    label: 'Recommendation',
                    value: formatVerdictLabel(verdict),
                    detail: 'This is the current top-line decision output inferred from the reasoning engine.',
                    tone: verdictTone,
                  }}
                  className="rounded-[14px] border border-[#D8E2F0] bg-[#173F8A] px-3 py-2 text-white"
                >
                  <p className="text-[11px] font-medium text-[#B9D1FF]">Recommendation</p>
                  <p className="mt-1 text-[12px] font-semibold text-white">
                    {formatVerdictLabel(verdict)}
                  </p>
                </InspectableFrame>
              </div>
            </div>
          </header>

          <section className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="motion-slide-right xl:sticky xl:top-4 xl:self-start">
              <div className="flex flex-col gap-4 xl:min-h-[calc(100vh-8rem)]">
                <SidebarSection
                  icon={LayoutDashboard}
                  title="Workspace"
                  subtitle="Navigation and active modules"
                  isOpen={sidebarSections.workspace}
                  onToggle={() => toggleSidebarSection('workspace')}
                >
                  <div className="space-y-2">
                    {WORKSPACE_MODULES.map((item, index) => (
                      <WorkspaceNavItem
                        key={item.label}
                        icon={item.icon}
                        label={item.label}
                        meta={item.meta}
                        active={index === 0}
                      />
                    ))}
                  </div>
                </SidebarSection>

                <SidebarSection
                  icon={SlidersHorizontal}
                  title="Controls"
                  subtitle="User parameters and working mode"
                  isOpen={sidebarSections.controls}
                  onToggle={() => toggleSidebarSection('controls')}
                >
                  <div>
                    <ControlLine label="User role" value="Senior Associate" />
                    <ControlLine label="Review forum" value={committeeMode} />
                    <ControlLine label="Coverage cell" value="PE / Corp Dev" />
                    <ControlLine label="Output mode" value="Committee ready" />
                    <ControlLine label="Escalation SLA" value={reviewHorizon} />
                  </div>
                  <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-1">
                    <button
                      type="button"
                      className="motion-pill inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#D1DCF0] bg-[#F4F8FF] px-3 py-2 text-[11px] font-semibold text-[#183B68] transition hover:border-[#B7C8E8] hover:bg-[#EEF4FF]"
                    >
                      <Download className="h-4 w-4" />
                      Export pack
                    </button>
                    <button
                      type="button"
                      className="motion-pill inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#D1DCF0] bg-[#F4F8FF] px-3 py-2 text-[11px] font-semibold text-[#183B68] transition hover:border-[#B7C8E8] hover:bg-[#EEF4FF]"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      Committee brief mode
                    </button>
                  </div>
                </SidebarSection>

                <SidebarSection
                  icon={Users}
                  title="Team context"
                  subtitle="Review ownership and accountability"
                  isOpen={sidebarSections.team}
                  onToggle={() => toggleSidebarSection('team')}
                >
                  <div className="space-y-2">
                    {WORKSPACE_TEAM.map((item) => (
                      <TeamLine
                        key={`${item.role}-${item.owner}`}
                        role={item.role}
                        owner={item.owner}
                        tag={item.tag}
                      />
                    ))}
                  </div>
                </SidebarSection>

                <button
                  type="button"
                  className="glass-panel motion-pill motion-curve-hover mt-auto inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#183B68] transition hover:bg-[#F4F8FF]"
                >
                  <Settings className="h-4 w-4 text-[#173F8A]" />
                  Settings
                </button>
              </div>
            </aside>

            <div className="space-y-6">
              <section className="glass-panel motion-surface motion-stagger-1 overflow-hidden p-4">
                <div className="flex flex-col gap-4 border-b border-[#E7EDF8] pb-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="rounded-[14px] bg-[#EEF4FF] p-3 text-[#173F8A]">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#183B68]">Evidence ingestion</p>
                      <h2 className="mt-1 text-lg font-semibold text-[#102A56]">
                        Intake and source extraction
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60708C]">
                        Attach a PDF or image, confirm the file state, and start the
                        extraction workflow. The pipeline status updates after the file card.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={runForensicAudit}
                    disabled={isAnalyzing}
                    className="motion-pill motion-curve-hover inline-flex items-center justify-center gap-2 rounded-full bg-[#173F8A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#12336F] disabled:cursor-not-allowed disabled:bg-[#B7C6E4]"
                  >
                    {isAnalyzing ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    {isAnalyzing ? 'Running forensic audit' : 'Execute forensic audit'}
                  </button>
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(event) => handleFileSelection(event.target.files?.[0] ?? null)}
                />

                {hasSelectedFile ? (
                  <div className="mt-4 grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
                    <div className="motion-slide-left motion-stagger-2 space-y-3">
                      <FileStatusCard file={file} isAnalyzing={isAnalyzing} compact />

                      <div className="motion-surface motion-curve-hover rounded-[18px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F6F9FF)] p-3 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                          <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="motion-pill motion-curve-hover inline-flex items-center justify-center gap-2 rounded-[12px] border border-[#D1DCF0] bg-white px-3 py-2.5 text-[12px] font-semibold text-[#183B68] transition hover:border-[#B7C8E8] hover:bg-[#F7FAFF]"
                          >
                            <UploadCloud className="h-4 w-4 text-[#173F8A]" />
                            Replace source file
                          </button>
                          <div className="grid grid-cols-2 gap-2">
                            <DataPoint label="File type" value={fileTypeMeta.label} accent="text-[#173F8A]" />
                            <DataPoint label="File size" value={formatFileSize(file?.size)} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="motion-slide-up motion-stagger-3 rounded-[18px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F6F9FF)] p-4 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
                      <div className="flex flex-col gap-3 border-b border-[#E5ECF7] pb-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-[#183B68]">
                            Extraction progress
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#60708C]">
                            Intake has been compacted after file selection. Processing now
                            runs in a horizontal rail to keep more room for downstream analysis.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="motion-pill rounded-full bg-[#EEF4FF] px-2.5 py-1 font-medium text-[#173F8A]">
                            {isAnalyzing ? 'Processing live' : 'Ready to run'}
                          </span>
                          <span className="font-mono text-[#60708C]">T+{elapsedSeconds}s</span>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-5">
                        {PIPELINE_STEPS.map((step, index) => (
                          <PipelineStep
                            key={step.label}
                            step={step}
                            elapsed={elapsedSeconds}
                            isAnalyzing={isAnalyzing}
                            layout="horizontal"
                            index={index}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_360px]">
                    <div className="motion-slide-left motion-stagger-2 space-y-4">
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        onDragEnter={() => setIsDragging(true)}
                        onDragOver={(event) => {
                          event.preventDefault()
                          setIsDragging(true)
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={`motion-surface motion-curve-hover flex min-h-56 w-full flex-col items-center justify-center rounded-[18px] border border-dashed px-5 py-6 text-center shadow-[0px_12px_30px_rgba(17,34,68,0.06)] transition ${
                          isDragging
                            ? 'border-[#173F8A] bg-[#EEF4FF]'
                            : 'border-[#C8D6EA] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] hover:bg-[#EEF4FF]'
                        }`}
                      >
                        <div className={`rounded-full bg-[#173F8A] px-3 py-1 text-xs font-semibold text-white shadow-sm ${isDragging ? 'motion-pulse-blue' : ''}`}>
                          Data room input
                        </div>
                        <p className="mt-4 text-base font-semibold text-[#183B68]">
                          Drop source materials here
                        </p>
                        <p className="mt-2 max-w-sm text-sm leading-6 text-[#60708C]">
                          Upload a balance sheet, management pack, statutory filing, or
                          diligence exhibit to initialize the workspace.
                        </p>
                        <p className="mt-4 font-mono text-xs text-[#60708C]">
                          {file ? `Selected: ${file.name}` : 'No file selected'}
                        </p>
                      </button>

                    <div className="grid gap-3 md:grid-cols-3">
                      <DataPoint
                        label="Accepted types"
                        value="pdf, png, jpg"
                        inspectable={buildInspectable({
                          category: 'intake',
                          label: 'Accepted types',
                          value: 'pdf, png, jpg',
                          detail: 'Clarif intake currently accepts uploaded PDF files and images.',
                          followUp: 'Confirm the uploaded source is a clean export so OCR and extraction quality stay high.',
                        })}
                      />
                      <DataPoint
                        label="Input channel"
                        value="Direct upload"
                        accent="text-[#173F8A]"
                        inspectable={buildInspectable({
                          category: 'intake',
                          label: 'Input channel',
                          value: 'Direct upload',
                          detail: 'The current workflow is based on a user-uploaded file rather than an API push or external connector.',
                          followUp: 'Check whether the current file version is the latest management-provided source before relying on the extracted output.',
                        })}
                      />
                      <DataPoint
                        label="Current file type"
                        value={file ? fileTypeMeta.label : 'Awaiting file'}
                        inspectable={buildInspectable({
                          category: 'intake',
                          label: 'Current file type',
                          value: file ? fileTypeMeta.label : 'Awaiting file',
                          detail: 'This tells Kirk what kind of evidence is currently driving extraction and AI interpretation.',
                          followUp: 'If the current file type is not the primary source, replace it before using the recommendation for committee review.',
                        })}
                      />
                    </div>
                    </div>

                    <div className="motion-slide-up motion-stagger-3 space-y-4">
                      <FileStatusCard file={file} isAnalyzing={isAnalyzing} />

                      <div className="motion-surface motion-curve-hover rounded-[18px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F6F9FF)] p-4 shadow-[0px_10px_26px_rgba(17,34,68,0.06)]">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#183B68]">
                              Extraction progress
                            </p>
                            <p className="mt-1 text-xs leading-5 text-[#60708C]">
                              Attach a source file to activate the extraction workflow and
                              collapse the intake area into a compact operator view.
                            </p>
                          </div>
                          <span className="font-mono text-xs text-[#60708C]">
                            T+{elapsedSeconds}s
                          </span>
                        </div>

                        <div className="mt-3 space-y-2">
                          {PIPELINE_STEPS.map((step, index) => (
                            <PipelineStep
                              key={step.label}
                              step={step}
                              elapsed={elapsedSeconds}
                              isAnalyzing={isAnalyzing}
                              index={index}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </section>

              <section className="glass-panel motion-surface motion-stagger-2 overflow-hidden p-4">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                  <div>
                    <p className="text-sm font-semibold text-[#60708C]">Company overview</p>
                    <div className="mt-4 flex items-center gap-3 text-[#60708C]">
                      <Building2 className="h-5 w-5 text-[#60708C]" />
                      <span className="text-sm font-medium text-[#60708C]">Target entity</span>
                    </div>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#183B68] md:text-4xl">
                      {entity || 'Awaiting target identification'}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60708C]">
                      This workspace consolidates extracted disclosures, external signals,
                      and heuristic diagnostics into a single decision-ready interface.
                    </p>

                    <div className="mt-4 grid gap-2 md:grid-cols-4">
                      <DataPoint
                        label="Prepared for"
                        value="Investment Committee"
                        inspectable={buildInspectable({
                          category: 'header',
                          label: 'Prepared for',
                          value: 'Investment Committee',
                          detail: 'This workspace is framed for an IC audience, which means Kirk should emphasize decision clarity, downside protection, and open questions.',
                        })}
                      />
                      <DataPoint
                        label="Primary user"
                        value="Senior Associate"
                        inspectable={buildInspectable({
                          category: 'header',
                          label: 'Primary user',
                          value: 'Senior Associate',
                          detail: 'The current operating persona is a diligence lead who needs synthesis, follow-up questions, and quick risk framing.',
                        })}
                      />
                      <DataPoint
                        label="Review cell"
                        value={committeeMode}
                        inspectable={buildInspectable({
                          category: 'header',
                          label: 'Review cell',
                          value: committeeMode,
                          detail: 'This indicates the current review forum or committee posture implied by the extracted data and reasoning engine.',
                        })}
                      />
                      <DataPoint
                        label="Escalation"
                        value={reviewHorizon}
                        inspectable={buildInspectable({
                          category: 'header',
                          label: 'Escalation',
                          value: reviewHorizon,
                          detail: 'This shows how urgently the current findings should be escalated based on internal and external risk signals.',
                        })}
                      />
                    </div>
                  </div>

                  <div
                    className={`rounded-[16px] border bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-5 shadow-[0px_12px_28px_rgba(17,34,68,0.06)] ${verdictClasses.border}`}
                  >
                    <p className="text-sm font-semibold text-[#60708C]">Committee recommendation</p>
                    <div className="mt-4 rounded-[16px] border border-[#D8E2F0] bg-[#F4F8FF] px-4 py-5 text-left">
                      <p className="text-xs font-medium text-[#60708C]">Recommendation</p>
                      <div className="mt-3 flex items-center gap-3">
                        <span className={`rounded-full px-3 py-1.5 text-[12px] font-semibold ${verdictClasses.badge}`}>
                          {formatVerdictLabel(verdict)}
                        </span>
                        <span className={`text-[32px] font-extrabold ${verdictClasses.text}`}>
                          {formatVerdictLabel(verdict)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <ControlLine label="Review owner" value="Engagement lead" />
                      <ControlLine label="Committee mode" value={committeeMode} />
                      <ControlLine label="Decision horizon" value={reviewHorizon} />
                    </div>
                  </div>
                </div>
              </section>

              <section className="motion-slide-up motion-stagger-3 grid gap-4 xl:grid-cols-3">
                <MetricCard
                  label="Current ratio"
                  value={formatMetric(currentRatio)}
                  detail={`Current assets ${formatCurrency(financials.current_assets)} vs current liabilities ${formatCurrency(financials.current_liabilities)}`}
                  tone={currentRatio < 1 ? 'critical' : currentRatio <= 1.5 ? 'warning' : 'healthy'}
                  gaugeValue={Number.isFinite(currentRatio) ? currentRatio * 40 : 100}
                  inspectable={buildInspectable({
                    category: 'metric',
                    label: 'Current ratio',
                    value: formatMetric(currentRatio),
                    detail: `Current assets ${formatCurrency(financials.current_assets)} versus current liabilities ${formatCurrency(financials.current_liabilities)}.`,
                    tone: currentRatio < 1 ? 'critical' : currentRatio <= 1.5 ? 'warning' : 'healthy',
                    followUp: 'Ask whether near-term liabilities are fully captured and whether receivables are genuinely collectible.',
                  })}
                />
                <MetricCard
                  label="Debt-to-equity"
                  value={formatMetric(debtToEquity)}
                  detail={`Debt ${formatCurrency(financials.total_debt)} vs equity ${formatCurrency(financials.total_equity)}`}
                  tone={debtToEquity > 2 ? 'critical' : debtToEquity >= 1 ? 'warning' : 'healthy'}
                  gaugeValue={Number.isFinite(debtToEquity) ? 100 - Math.min(100, debtToEquity * 30) : 8}
                  inspectable={buildInspectable({
                    category: 'metric',
                    label: 'Debt-to-equity',
                    value: formatMetric(debtToEquity),
                    detail: `Debt ${formatCurrency(financials.total_debt)} versus equity ${formatCurrency(financials.total_equity)}.`,
                    tone: debtToEquity > 2 ? 'critical' : debtToEquity >= 1 ? 'warning' : 'healthy',
                    followUp: 'Confirm covenant headroom, maturity profile, and whether shareholder loans distort the true leverage picture.',
                  })}
                />
                <MetricCard
                  label="Net profit margin"
                  value={formatMetric(netProfitMargin, '%')}
                  detail={`Net income ${formatCurrency(financials.net_income)} with equity proxy ${formatCurrency(financials.total_equity)}`}
                  tone={netProfitMargin < 0 ? 'critical' : netProfitMargin < 10 ? 'warning' : 'healthy'}
                  gaugeValue={Math.max(8, Math.min(100, Math.abs(netProfitMargin) * 3))}
                  inspectable={buildInspectable({
                    category: 'metric',
                    label: 'Net profit margin',
                    value: formatMetric(netProfitMargin, '%'),
                    detail: `Net income ${formatCurrency(financials.net_income)} with equity proxy ${formatCurrency(financials.total_equity)}.`,
                    tone: netProfitMargin < 0 ? 'critical' : netProfitMargin < 10 ? 'warning' : 'healthy',
                    followUp: 'Validate whether earnings quality supports the margin or whether one-off accounting effects are inflating the result.',
                  })}
                />
              </section>

              <section className="motion-slide-up motion-stagger-4 grid gap-4 xl:grid-cols-4">
                <DataPoint
                  label="Operating cash flow"
                  value={formatCurrency(financials.operating_cash_flow)}
                  accent={financials.operating_cash_flow < 0 ? 'text-[#A15C07]' : 'text-[#0B6E4F]'}
                  inspectable={buildInspectable({
                    category: 'metric',
                    label: 'Operating cash flow',
                    value: formatCurrency(financials.operating_cash_flow),
                    detail: 'Operating cash flow shows whether the business is actually generating cash from operations rather than only reporting accounting profit.',
                    tone: financials.operating_cash_flow < 0 ? 'warning' : 'healthy',
                  })}
                />
                <DataPoint
                  label="Net income"
                  value={formatCurrency(financials.net_income)}
                  accent={financials.net_income < 0 ? 'text-[#B42318]' : 'text-[#102A56]'}
                  inspectable={buildInspectable({
                    category: 'metric',
                    label: 'Net income',
                    value: formatCurrency(financials.net_income),
                    detail: 'Net income is the reported earnings figure that the market or management may emphasize most heavily.',
                    tone: financials.net_income < 0 ? 'critical' : 'healthy',
                  })}
                />
                <DataPoint
                  label="External risk hits"
                  value={formatMetric(riskSignalsCount)}
                  accent={getToneClasses(externalRiskTone).text}
                  inspectable={buildInspectable({
                    category: 'external',
                    label: 'External risk hits',
                    value: formatMetric(riskSignalsCount),
                    detail: 'This counts flagged external keywords across Exa results and acts as a crude proxy for external controversy pressure.',
                    tone: externalRiskTone,
                  })}
                />
                <DataPoint
                  label="Transparency score"
                  value={refinedReport.transparencyScore}
                  accent={verdictClasses.text}
                  inspectable={buildInspectable({
                    category: 'reasoning',
                    label: 'Transparency score',
                    value: refinedReport.transparencyScore,
                    detail: 'This score comes from the reasoning layer and reflects how complete and internally consistent the available disclosure appears.',
                    tone: verdictTone,
                  })}
                />
              </section>

              <Suspense
                fallback={
                  <div className="glass-panel flex min-h-[420px] items-center justify-center p-4 text-sm text-[#60708C]">
                    Loading dense analytics deck...
                  </div>
                }
              >
                <div className="space-y-2">
                  {aiSignalError ? (
                    <div className="rounded-[14px] border border-[#F1DFB8] bg-[#FFF8E8] px-3 py-2 text-[11px] font-medium text-[#A15C07]">
                      AI signal layer partial: {aiSignalError}
                    </div>
                  ) : null}
                  <DenseAnalyticsDeck
                    financials={financials}
                    aiSignal={aiSignal}
                    exaItems={exaItems}
                    currentRatio={currentRatio}
                    debtToEquity={debtToEquity}
                    netProfitMargin={netProfitMargin}
                    hasCashQualityRisk={hasCashQualityRisk}
                    inspectMode={isMagicWandMode}
                    onInspect={handleInspectSelection}
                  />
                </div>
              </Suspense>

              <section className="motion-slide-up motion-stagger-5 grid gap-4 2xl:grid-cols-[0.85fr_1.15fr]">
                <div className="glass-panel p-4">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-[#60708C]" />
                    <div>
                      <p className="text-sm font-semibold text-[#60708C]">
                        Management disclosures
                      </p>
                      <h2 className="mt-1 text-xl font-semibold text-[#183B68]">
                        Extracted financial ledger
                      </h2>
                    </div>
                  </div>

                  <div className="mt-5 overflow-hidden rounded-[18px] border border-[#D8E2F0]">
                    <table className="w-full border-collapse text-left">
                      <thead className="bg-[#F4F8FF]">
                        <tr>
                          <th className="px-4 py-3 text-xs font-medium text-[#60708C]">
                            Field
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-[#60708C]">
                            Value
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {internalRows.map(([key, value]) => (
                          <tr
                            key={key}
                            className={`border-t border-[#EEF2FA] ${
                              isMagicWandMode
                                ? 'cursor-crosshair transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#EEF4FF]'
                                : ''
                            }`}
                            onClick={
                              isMagicWandMode
                                ? (event) =>
                                    handleInspectSelection({
                                      category: 'ledger',
                                      label: key.replaceAll('_', ' '),
                                      value: formatCurrency(value),
                                      detail: 'This value was extracted directly from the uploaded financial payload.',
                                      followUp:
                                        'Trace this line back to the source statement and confirm whether any classification or OCR issue changed the meaning.',
                                    }, event)
                                : undefined
                            }
                            onKeyDown={
                              isMagicWandMode
                                ? (event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault()
                                      handleInspectSelection({
                                        category: 'ledger',
                                        label: key.replaceAll('_', ' '),
                                        value: formatCurrency(value),
                                        detail: 'This value was extracted directly from the uploaded financial payload.',
                                        followUp:
                                          'Trace this line back to the source statement and confirm whether any classification or OCR issue changed the meaning.',
                                      }, {
                                        bounds: event.currentTarget.getBoundingClientRect(),
                                      })
                                    }
                                  }
                                : undefined
                            }
                            tabIndex={isMagicWandMode ? 0 : undefined}
                            role={isMagicWandMode ? 'button' : undefined}
                          >
                            <td className="px-4 py-3 text-sm capitalize text-[#60708C]">
                              {key.replaceAll('_', ' ')}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-sm text-[#102A56]">
                              {formatCurrency(value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="glass-panel p-4">
                  <div className="flex items-center gap-3">
                    <Newspaper className="h-5 w-5 text-[#60708C]" />
                    <div>
                      <p className="text-sm font-semibold text-[#60708C]">External signals</p>
                      <h2 className="mt-1 text-xl font-semibold text-[#183B68]">
                        Market, legal, and tax monitor
                      </h2>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2">
                    <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2 text-[11px] text-[#60708C]">
                      <span>{exaItems.length} source hits</span>
                      <span>{riskSignalsCount} flagged keywords</span>
                      <span className={getToneClasses(externalRiskTone).text}>
                        External tone {formatToneLabel(externalRiskTone)}
                      </span>
                    </div>

                      <div className="grid max-h-[520px] gap-2 overflow-y-auto pr-1 xl:grid-cols-2">
                      {exaItems.length ? (
                        exaItems.map((item) => (
                          <NewsCard
                            key={item.id}
                            item={item}
                            inspectable={buildInspectable({
                              category: 'news',
                              label: item.title,
                              value: `${item.domain} / ${item.publishedDate}`,
                              detail: item.preview || 'No article preview was available.',
                              tone: item.tone,
                              followUp:
                                'Decide whether this item changes legal, tax, or reputational downside and whether it needs direct management explanation.',
                            })}
                          />
                        ))
                      ) : (
                        <div className="motion-surface rounded-[14px] border border-dashed border-[#C8D6EA] bg-[#F7FAFF] p-4 text-sm text-[#60708C] xl:col-span-2">
                          External intelligence cards will populate after Exa signal retrieval.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="glass-panel motion-surface motion-stagger-6 p-4">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-[#60708C]" />
                  <div>
                    <p className="text-sm font-semibold text-[#60708C]">Reasoning engine output</p>
                    <h2 className="mt-1 text-xl font-semibold text-[#183B68]">
                      Steering memo and decision framing
                    </h2>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
                  <RefinedInsightCard
                    icon={BadgeAlert}
                    eyebrow="Executive take"
                    title={`Decision bias: ${formatVerdictLabel(refinedReport.verdict)}`}
                    body={refinedReport.executiveSummary}
                    tone={verdictTone}
                    inspectable={buildInspectable({
                      category: 'reasoning',
                      label: 'Executive take',
                      value: formatVerdictLabel(refinedReport.verdict),
                      detail: refinedReport.executiveSummary,
                      tone: verdictTone,
                    })}
                  />
                  <RefinedInsightCard
                    icon={Binary}
                    eyebrow="Disclosure quality"
                    title={`Transparency score ${refinedReport.transparencyScore}`}
                    body={refinedReport.disclosureGaps}
                    tone={refinedReport.disclosureGaps === 'No explicit gaps listed' ? 'healthy' : 'warning'}
                    inspectable={buildInspectable({
                      category: 'reasoning',
                      label: 'Disclosure quality',
                      value: refinedReport.transparencyScore,
                      detail: refinedReport.disclosureGaps,
                      tone:
                        refinedReport.disclosureGaps === 'No explicit gaps listed' ? 'healthy' : 'warning',
                    })}
                  />
                  <RefinedInsightCard
                    icon={Radar}
                    eyebrow="Cross-check"
                    title="Internal vs external contradiction scan"
                    body={refinedReport.paradoxes}
                    tone={externalRiskTone}
                    inspectable={buildInspectable({
                      category: 'reasoning',
                      label: 'Cross-check',
                      value: externalRiskTone,
                      detail: refinedReport.paradoxes,
                      tone: externalRiskTone,
                    })}
                  />
                  <RefinedInsightCard
                    icon={TriangleAlert}
                    eyebrow="Regulatory surface"
                    title="Legal and tax signal synopsis"
                    body={
                      refinedReport.topExternalSignal
                        ? `${refinedReport.legalSignals} Top cited item: ${refinedReport.topExternalSignal.title}.`
                        : refinedReport.legalSignals
                    }
                    tone={externalRiskTone}
                    inspectable={buildInspectable({
                      category: 'reasoning',
                      label: 'Regulatory surface',
                      value: externalRiskTone,
                      detail: refinedReport.legalSignals,
                      tone: externalRiskTone,
                    })}
                  />
                </div>

                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  <div className="motion-surface motion-curve-hover rounded-[18px] border border-[#D8E2F0] bg-[#F4F8FF] p-4">
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-[#B42318]" />
                      <p className="text-sm font-semibold text-[#183B68]">Critical red flags</p>
                    </div>
                    <div className="mt-4 space-y-3">
                      {refinedReport.redFlags.length ? (
                        refinedReport.redFlags.map((flag, index) => (
                          <div
                            key={`${flag}-${index}`}
                            className="motion-surface motion-curve-hover rounded-[16px] border border-[#F0C9C6] bg-[#FFF1F0] p-4 text-sm leading-6 text-[#183B68]"
                          >
                            {flag}
                          </div>
                        ))
                      ) : (
                        <div className="motion-surface rounded-[16px] border border-[#D8E2F0] bg-white p-4 text-sm text-[#60708C]">
                          No explicit red flag list was provided by the reasoning engine.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="motion-surface motion-curve-hover rounded-[18px] border border-[#D8E2F0] bg-[#F4F8FF] p-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#173F8A]" />
                      <p className="text-sm font-semibold text-[#183B68]">Strategic arguments</p>
                    </div>
                    <div className="mt-4 space-y-3">
                      {refinedReport.theses.length ? (
                        refinedReport.theses.map((thesis, index) => (
                          <div
                            key={`${thesis}-${index}`}
                            className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-white p-4 text-sm leading-6 text-[#183B68]"
                          >
                            {thesis}
                          </div>
                        ))
                      ) : (
                        <div className="motion-surface rounded-[16px] border border-[#D8E2F0] bg-white p-4 text-sm text-[#60708C]">
                          No structured thesis list was found in the current report.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <details className="motion-surface motion-curve-hover mt-4 rounded-[18px] border border-[#D8E2F0] bg-[#F4F8FF] p-4">
                  <summary className="motion-pill cursor-pointer list-none text-sm font-semibold text-[#183B68]">
                    View raw reasoning appendix
                  </summary>
                  <div className="prose mt-3 max-w-none rounded-[18px] border border-[#D8E2F0] bg-white p-4">
                    <Suspense
                      fallback={
                        <div className="text-sm text-[#60708C]">Loading report renderer...</div>
                      }
                    >
                      <MarkdownReport markdown={markdown} />
                    </Suspense>
                  </div>
                </details>
              </section>
            </div>
          </section>
        </div>
      </main>

      <MagicWandOverlay insight={magicWandInsight} />
      <SystemExceptionModal
        exception={systemException}
        onClose={() => setSystemException(null)}
      />
      <KirkDock
        panelMode={kirkPanelMode}
        onTogglePanel={toggleKirkPanel}
        isMagicWandMode={isMagicWandMode}
        onToggleMagicWand={toggleMagicWandMode}
        notifications={kirkNotifications}
        messages={kirkMessages}
        inputValue={kirkInput}
        onInputChange={setKirkInput}
        onSubmit={askKirk}
        isLoading={isKirkLoading}
        quickPrompts={[
          'Summarize the current investment stance',
          'What should we ask management next?',
          'Which signal matters most right now?',
        ]}
      />
    </>
  )
}

export default App

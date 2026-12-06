import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  PrinterIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import api, { extractErrorMessage, formatPKR, type ApiResponse } from '../lib/api'
import type { GenerateDossierRequestPayload } from '../types/api'

interface StageItem {
  stage: number
  code: string
  title: string
  authority: string
  portal_url: string
  est_timeline: string
  est_govt_fee_pkr: number
  why_mandatory: string
  required_inputs: string[]
  output_documents: string[]
}

interface StatutoryDossier {
  company_legal_name: string
  generated_date: string
  rto_jurisdiction: string
  dossier_hash: string
  documents: { doc_code: string; title: string; body: string }[]
}

export function FBRLaunchpadPage() {
  const [stages, setStages] = useState<StageItem[]>([])
  const [completedStages, setCompletedStages] = useState<number[]>([1])

  // Interactive Zero-to-Legal Dossier Generator
  const [companyName, setCompanyName] = useState('Pak AgriNova Systems')
  const [city, setCity] = useState('Islamabad')
  const [sector, setSector] = useState('AgriTech / IoT & SaaS')
  const [officerName, setOfficerName] = useState('Dr. Zoya Sikandar')
  const [officerCnic, setOfficerCnic] = useState('61101-2948102-8')
  const [incubatorName, setIncubatorName] = useState('NIC Islamabad')
  const [generating, setGenerating] = useState(false)
  const [dossier, setDossier] = useState<StatutoryDossier | null>(null)

  useEffect(() => {
    api
      .get<{ stages: StageItem[] }>('/fbr/roadmap')
      .then((res) => setStages(res.data.stages || []))
      .catch(() => {})
  }, [])

  const toggleStage = (num: number) => {
    setCompletedStages((prev) =>
      prev.includes(num) ? prev.filter((x) => x !== num) : [...prev, num]
    )
  }

  const handleGeneratePack = async (e: React.FormEvent) => {
    e.preventDefault()
    setGenerating(true)
    try {
      const res = await api.post<
        StatutoryDossier,
        ApiResponse<StatutoryDossier>,
        GenerateDossierRequestPayload
      >('/fbr/generate-dossier', {
        proposed_company_name: companyName,
        city,
        sector,
        principal_officer_name: officerName,
        principal_officer_cnic: officerCnic,
        incubator_name: incubatorName,
      })
      setDossier(res.data)
      toast.success('Generated ready-to-file FBR Form 181, SECP & ICAP Statutory Dossier!')
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="hero-naya-mesh rounded-3xl border border-[#BBF7D0] p-8 sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Startup Statutory Readiness · Zero-to-Private Limited &amp; FBR Audit
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-[#0A0F0D] sm:text-5xl">
              From <span className="text-[#16A34A]">Stage Zero</span> to SECP, FBR &amp; Audit Ready
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#374151]">
              Coming straight out of a university lab or NIC cohort with zero paperwork? Follow Pakistan&apos;s
              exact 5-step legal &amp; tax pathway (`SECP eZfile` &rarr; `Corporate IBAN` &rarr; `FBR IRIS Form 181
              NTN & ATL` &rarr; `PSEB` &rarr; `ICAP Statutory Audit`) and auto-generate your Board Resolutions below.
            </p>
          </div>
          <Link to="/founder/new" className="btn-emerald shrink-0 px-6 py-3 text-sm">
            Already Incorporated? List Startup &rarr;
          </Link>
        </div>
      </div>

      {/* 5-Stage Interactive Pakistani Ground-Truth Roadmap */}
      <div className="mt-8 space-y-4">
        {stages.map((st) => {
          const done = completedStages.includes(st.stage)
          return (
            <div
              key={st.code}
              className={`rounded-2xl border bg-white p-6 shadow-sm transition ${
                done ? 'border-[#16A34A]' : 'border-[#E5E7EB]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStage(st.stage)}
                    className={`flex h-9 w-9 items-center justify-center rounded-full font-bold transition ${
                      done
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    {done ? <CheckCircleIcon className="h-5 w-5" /> : st.stage}
                  </button>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0A0F0D]">{st.title}</h3>
                    <p className="text-xs text-[#6B7280]">
                      {st.authority} · Timeline: <strong>{st.est_timeline}</strong> · Est. Official Fee:{' '}
                      <strong className="num-mono text-[#15803D]">
                        {st.est_govt_fee_pkr === 0 ? 'Rs 0 (Free Online)' : formatPKR(st.est_govt_fee_pkr)}
                      </strong>
                    </p>
                  </div>
                </div>

                <a
                  href={st.portal_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline-emerald px-4 py-1.5 text-xs"
                >
                  Open Official Portal <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                </a>
              </div>

              <p className="mt-3 rounded-xl bg-[#F8FCF9] p-3 text-xs text-[#14532D]">
                <strong>Why On-Ground Law Requires This:</strong> {st.why_mandatory}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div>
                  <p className="font-bold uppercase tracking-wider text-[#374151]">Required Checklist</p>
                  <ul className="mt-1.5 space-y-1 text-[#4B5563]">
                    {st.required_inputs.map((inp, i) => (
                      <li key={i}>• {inp}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wider text-[#15803D]">
                    Verified Output Documents (For CapNest Vault)
                  </p>
                  <ul className="mt-1.5 space-y-1 font-medium text-[#0A0F0D]">
                    {st.output_documents.map((out, i) => (
                      <li key={i}>✓ {out}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Interactive Board Resolution & FBR Form 181 Dossier Generator */}
      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#DCFCE7] bg-white p-7 shadow-sm lg:col-span-5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF08A] px-3 py-1 text-xs font-bold text-[#713F12]">
            <SparklesIcon className="h-3.5 w-3.5" />
            Instant Statutory Pack Builder
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-[#0A0F0D]">
            Generate Your FBR Form 181 &amp; Audit Pack
          </h2>
          <p className="mt-1 text-xs text-[#4B5563]">
            Generates customized Pakistani Board Resolutions (Principal Officer appointment for FBR IRIS), SECP
            Subscribers Schedule, and ICAP Section 246 First-Auditor Protocol.
          </p>

          <form onSubmit={handleGeneratePack} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-bold">Proposed Company Name</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 text-sm font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold">RTO City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                >
                  {['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi', 'Peshawar', 'Sialkot', 'Faisalabad', 'Quetta'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold">Incubator Cohort</label>
                <input
                  type="text"
                  value={incubatorName}
                  onChange={(e) => setIncubatorName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold">Principal Officer Full Name (CEO)</label>
              <input
                type="text"
                required
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Principal Officer 13-Digit CNIC</label>
              <input
                type="text"
                required
                value={officerCnic}
                onChange={(e) => setOfficerCnic(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 num-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold">Principal Business Line</label>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2 text-sm"
              />
            </div>

            <button type="submit" disabled={generating} className="btn-emerald w-full py-3 text-sm">
              <DocumentTextIcon className="h-4 w-4" />
              {generating ? 'Drafting Statutory Pack...' : 'Generate Printable FBR & SECP Pack'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7">
          {dossier ? (
            <div className="space-y-4 rounded-3xl border border-[#16A34A] bg-white p-7 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
                <div>
                  <span className="num-mono text-xs font-bold text-[#16A34A]">{dossier.dossier_hash}</span>
                  <h3 className="font-display text-2xl font-bold text-[#0A0F0D]">
                    {dossier.company_legal_name}
                  </h3>
                  <p className="text-xs text-[#4B5563]">{dossier.rto_jurisdiction}</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-outline-emerald px-4 py-2 text-xs"
                >
                  <PrinterIcon className="h-4 w-4" />
                  Print / Save PDF
                </button>
              </div>

              {dossier.documents.map((doc) => (
                <div key={doc.doc_code} className="rounded-2xl border border-[#E5E7EB] bg-[#FAFCFA] p-4">
                  <p className="text-xs font-bold text-[#15803D]">{doc.title}</p>
                  <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#1F2937]">
                    {doc.body}
                  </pre>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full min-h-[340px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#BBF7D0] bg-[#F8FCF9] p-8 text-center">
              <DocumentTextIcon className="h-12 w-12 text-[#16A34A]" />
              <h3 className="mt-3 font-display text-xl font-bold text-[#0A0F0D]">
                Ready-to-File FBR &amp; SECP Statutory Dossier Preview
              </h3>
              <p className="mt-1 max-w-md text-xs text-[#4B5563]">
                Fill your startup name and Principal Officer CNIC on the left and click{' '}
                <strong>Generate Printable FBR &amp; SECP Pack</strong> to produce your official Board
                Resolutions and ICAP audit trail checklist.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

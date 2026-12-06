import React from 'react'
import { PrinterIcon, ShieldCheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { formatInstrumentLabel, formatPKR } from '../../lib/api'
import type { CertificateDossier } from '../../types/capnest'
import { CapNestLogo } from '../layout/CapNestLogo'

interface Props {
  certificate: CertificateDossier | null
  onClose: () => void
}

export const CertificateModal: React.FC<Props> = ({ certificate, onClose }) => {
  if (!certificate) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-[#D8D3C8] overflow-hidden my-8">
        {/* Top Obsidian Header */}
        <div className="surface-obsidian rounded-none px-8 py-6 flex items-center justify-between">
          <CapNestLogo light />
          <div className="text-right">
            <div className="text-[11px] font-mono uppercase tracking-widest text-amber-300">
              Beneficial SPV Allocation Certificate
            </div>
            <div className="mt-0.5 font-mono text-sm text-white">{certificate.certificate_no}</div>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="p-8 space-y-6 bg-[#FCFBF8]">
          <div className="border-b border-[#E5E0D4] pb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#647084]">
                Issuing SECP (Private) Limited Venture
              </p>
              <h2 className="font-serif text-3xl text-[#0B1220] mt-0.5">
                {certificate.startup_legal_name}
              </h2>
              <p className="text-xs font-mono text-[#475569] mt-1">
                SECP CUIN: {certificate.secp_cuin} · FBR Corporate NTN: {certificate.fbr_ntn} · SPV Series:{' '}
                {certificate.spv_vehicle_code}
              </p>
            </div>
            {certificate.shariah_certified && (
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3D3E]/10 border border-[#0F3D3E]/25 px-3 py-1.5 text-xs font-semibold text-[#0F3D3E]">
                <ShieldCheckIcon className="h-4 w-4" />
                Shariah Screened Structure
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg bg-white p-4 border border-[#E5E0D4]">
              <div className="text-xs text-[#647084]">Beneficial Syndicate Holder</div>
              <div className="font-semibold text-[#0B1220] mt-0.5">{certificate.investor_name}</div>
              <div className="font-mono text-xs text-[#475569] mt-1">CNIC: {certificate.investor_cnic}</div>
              <div className="font-mono text-[11px] text-[#647084] mt-0.5 break-all">
                IBAN: {certificate.investor_iban}
              </div>
            </div>

            <div className="rounded-lg bg-white p-4 border border-[#E5E0D4]">
              <div className="text-xs text-[#647084]">Escrowed Syndicate Principal</div>
              <div className="font-mono text-xl font-bold text-[#0B1220] tabular-nums mt-0.5">
                {formatPKR(certificate.amount_pkr)}
              </div>
              <div className="font-mono text-xs text-[#B45309] mt-1">
                Beneficial Pool Share: {certificate.equity_percent.toFixed(4)}%
              </div>
              <div className="text-[11px] text-[#647084] mt-0.5">
                {formatInstrumentLabel(certificate.deal_instrument)}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#F3EFE6] p-4 border border-[#DFD9CA] text-xs text-[#334155] space-y-1.5">
            <div>
              <strong>Non-Custodial Escrow Trustee:</strong> {certificate.escrow_trustee}
            </div>
            <div>
              <strong>Cap-Table Seat Structure:</strong>{' '}
              {certificate.allocation_type === 'spv_nominee'
                ? 'Single-Line Nominee SPV Beneficial Unit (occupies 1 consolidated legal seat under Section 2(49) Companies Act 2017)'
                : 'Direct Private Placement Allotment (Form-3 / Form-A)'}
            </div>
            <div>
              <strong>Carry &amp; Fee Covenant:</strong> {certificate.carry_fee_note}
            </div>
            <div className="font-mono text-[11px] text-[#647084] pt-1 break-all">
              Audit Hash: {certificate.audit_hash} · Issued:{' '}
              {new Date(certificate.issued_at).toLocaleDateString('en-PK', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 no-print">
            <button onClick={() => window.print()} className="btn-obsidian">
              <PrinterIcon className="h-4 w-4" />
              Print / Save PDF Certificate
            </button>
            <button onClick={onClose} className="btn-ivory">
              <XMarkIcon className="h-4 w-4" />
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

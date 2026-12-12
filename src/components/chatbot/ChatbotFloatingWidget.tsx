import React, { useContext, useState } from 'react'
import { X, Bot, Sparkles, ChevronDown } from 'lucide-react'
import { ChatbotPage } from '../../pages/ChatbotPage'
import { AuthContext } from '../../auth/context'
import { roleFromToken, type UserRole } from '../../auth/role'

const WIDGET_LABELS: Record<UserRole, { button: string; header: string }> = {
  ODONTOLOGO: {
    button: 'Copiloto Clínico',
    header: 'Copiloto Clínico · Odontología',
  },
  ADMINISTRADOR: {
    button: 'Asistente Admin',
    header: 'Asistente de Gestión y RAG',
  },
  RECEPCIONISTA: {
    button: 'Asistente Recepción',
    header: 'Asistente de Recepción',
  },
  PACIENTE: {
    button: 'Asistente IA',
    header: 'Consultas rápidas con fuentes',
  },
}

export const ChatbotFloatingWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const auth = useContext(AuthContext)
  const session = auth?.session
  const role: UserRole =
    session?.role || (session?.token ? roleFromToken(session.token) : null) || 'PACIENTE'
  const labels = WIDGET_LABELS[role]

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Floating assistant panel */}
      {isOpen && (
        <div className="mb-3.5 w-[94vw] sm:w-[440px] md:w-[480px] max-w-[480px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-2xl ring-1 ring-slate-900/5 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800/80 bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-[13px] font-semibold tracking-tight text-white">{labels.header}</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  NovaDent · En línea
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              title="Minimizar asistente"
              aria-label="Minimizar asistente"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="p-3.5">
            <ChatbotPage compact />
          </div>
        </div>
      )}

      {/* Floating launcher button */}
      <button
        type="button"
        data-tour="chatbot-widget"
        onClick={() => setIsOpen(!isOpen)}
        className="group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 px-4.5 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/30"
        aria-label={isOpen ? 'Cerrar asistente IA' : 'Abrir asistente IA'}
        title={isOpen ? 'Cerrar asistente IA' : `Abrir ${labels.button}`}
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" aria-hidden="true" />
            <span>Cerrar Asistente</span>
          </>
        ) : (
          <>
            <div className="relative">
              <Bot className="h-5 w-5" aria-hidden="true" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-indigo-600 bg-emerald-400 animate-pulse" />
            </div>
            <span>{labels.button}</span>
          </>
        )}
      </button>
    </div>
  )
}

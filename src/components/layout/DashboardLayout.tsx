import React, { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'
import { ChatbotFloatingWidget } from '../chatbot/ChatbotFloatingWidget'

export const DashboardLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const location = useLocation()
  const isChatbotRoute = location.pathname.startsWith('/chatbot')

  return (
    <div className="clinic-backdrop app-container relative flex min-h-screen">
      {/* Barra lateral de navegación */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Contenedor vertical derecho */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior de navegación */}
        <Navbar onToggleSidebar={() => setIsSidebarOpen(prev => !prev)} />

        {/* Ventana dinámica donde se inyectan las vistas de cada módulo */}
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1680px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Widget flotante del Chatbot IA adaptado por rol en todo el sistema salvo en la vista completa */}
      {!isChatbotRoute && <ChatbotFloatingWidget />}
    </div>
  )
}

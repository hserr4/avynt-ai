import { Suspense, lazy } from 'react'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Layout } from './components/layout/Layout'
import LoginPage from './components/auth/LoginPage'
import { AuthProvider } from './context/AuthContext'
import { ChatProvider } from './context/ChatContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'

const DashboardPage = lazy(() => import('./components/dashboard/DashboardPage'))
const ChatPage = lazy(() => import('./components/chat/chat-page'))
const AgentsPage = lazy(() => import('./components/agents/AgentsPage'))
const TasksPage = lazy(() => import('./components/tasks/TasksPage'))
const ModelsPage = lazy(() => import('./components/models/ModelsPage'))
const FilesPage = lazy(() => import('./components/files/FilesPage'))
const AdminPage = lazy(() => import('./components/admin/AdminPage'))

function PageFallback() {
  return (
    <div className="flex h-full min-h-[240px] items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  )
}

function withSuspense(node) {
  return <Suspense fallback={<PageFallback />}>{node}</Suspense>
}

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ChatProvider>
        <Layout />
      </ChatProvider>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: withSuspense(<DashboardPage />) },
      { path: 'chat', element: withSuspense(<ChatPage />) },
      { path: 'agents', element: withSuspense(<AgentsPage />) },
      { path: 'tasks', element: withSuspense(<TasksPage />) },
      { path: 'models', element: withSuspense(<ModelsPage />) },
      { path: 'files', element: withSuspense(<FilesPage />) },
      { path: 'admin', element: withSuspense(<AdminPage />) },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])

function AppToaster() {
  const { theme } = useTheme()
  return <Toaster position="top-right" richColors theme={theme} />
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <AppToaster />
      </AuthProvider>
    </ThemeProvider>
  )
}

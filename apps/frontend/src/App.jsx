import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import LoginPage from './components/auth/LoginPage'
import ChatPage from './components/chat/chat-page'
import DashboardPage from './components/dashboard/DashboardPage'
import AgentsPage from './components/agents/AgentsPage'
import TasksPage from './components/tasks/TasksPage'
import ModelsPage from './components/models/ModelsPage'
import FilesPage from './components/files/FilesPage'
import AdminPage from './components/admin/AdminPage'
import { AuthProvider } from './context/AuthContext'
import { ChatProvider } from './context/ChatContext'

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ChatProvider>
        <Layout />
      </ChatProvider>
    ),
    children: [
      { index: true, element: <NavigateToChat /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'chat', element: <ChatPage /> },
      { path: 'agents', element: <AgentsPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'models', element: <ModelsPage /> },
      { path: 'files', element: <FilesPage /> },
      { path: 'admin', element: <AdminPage /> },
    ],
  },
  { path: '/login', element: <LoginPage /> },
])

function NavigateToChat() {
  return <Navigate to="/chat" replace />
}

function AppInner() {
  // AuthProvider no topo: LoginPage e Layout compartilham o mesmo contexto
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}

export default AppInner

import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Layout } from './layout/Layout'
import LoginPage from '../auth/LoginPage'
import DashboardPage from '../dashboard/DashboardPage'
import ChatPage from '../chat/ChatPage'
import AgentsPage from '../agents/AgentsPage'
import TasksPage from '../tasks/TasksPage'
import ModelsPage from '../models/ModelsPage'
import FilesPage from '../files/FilesPage'
import AdminPage from '../admin/AdminPage'
import { useAuth } from '../context/AuthContext'

function App() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background dark:bg-gray-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-avynt-600 rounded-full flex items-center justify-center animate-spin">
            <span className="text-white font-bold">A</span>
          </div>
          <span className="text-lg font-medium">Carregando AVYNT AI...</span>
        </div>
      </div>
    )
  }

  const router = createBrowserRouter([
    {
      path: '/',
      element: <Layout />,
      children: [
        { index: false, element: <NavigateTo /> },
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

  return <RouterProvider router={router} />
}

function NavigateTo() {
  return null
}

export default App

import React from 'react'

export const routes = {
  LOGIN: '/login',
  DASHBOARD: '/',
  CHAT: '/chat',
  AGENTS: '/agents',
  TASKS: '/tasks',
  MODELS: '/models',
  FILES: '/files',
  ADMIN: '/admin',
}

export const publicRoutes = [routes.LOGIN]
export const protectedRoutes = [
  routes.DASHBOARD,
  routes.CHAT,
  routes.AGENTS,
  routes.TASKS,
  routes.MODELS,
  routes.FILES,
  routes.ADMIN,
]

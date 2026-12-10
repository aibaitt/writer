import { LoginScreen } from './components/auth/LoginScreen'
import { Dashboard } from './components/dashboard/Dashboard'
import { ProjectWorkspace } from './components/workspace/ProjectWorkspace'
import { AppProvider, useApp } from './context/AppContext'

function AppShell() {
  const { user, activeProject } = useApp()

  if (!user) {
    return <LoginScreen />
  }

  if (activeProject) {
    return <ProjectWorkspace />
  }

  return <Dashboard />
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  )
}

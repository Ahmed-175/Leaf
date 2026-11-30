import { useState } from 'react'
import type { JSX } from 'react'
import { useApp } from './store/AppContext'
import { GraphView } from './components/GraphView'
import { ImportDialog } from './components/ImportDialog'
import { InboxPanel } from './components/InboxPanel'
import { Notices } from './components/Notices'
import { LoadErrorScreen, LoadingScreen } from './components/Screens'
import { SettingsModal } from './components/SettingsModal'
import { Toasts } from './components/Toasts'
import { TopBar } from './components/TopBar'
import { Workspace } from './components/Workspace'

export function App(): JSX.Element {
  const { loading, loadError, reload, view } = useApp()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [inboxOpen, setInboxOpen] = useState(false)

  if (loading) return <LoadingScreen />
  if (loadError) return <LoadErrorScreen message={loadError} onReload={reload} />

  return (
    <div className="flex h-full flex-col overflow-hidden bg-paper">
      <TopBar
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenInbox={() => setInboxOpen(true)}
      />
      <Notices />
      <main className="relative min-h-0 flex-1">
        {view === 'graph' ? <GraphView /> : <Workspace />}
      </main>
      <Toasts />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <InboxPanel open={inboxOpen} onClose={() => setInboxOpen(false)} />
      <ImportDialog />
    </div>
  )
}

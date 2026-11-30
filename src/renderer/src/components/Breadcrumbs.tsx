import { Fragment } from 'react'
import type { JSX } from 'react'
import { nodePath } from '../lib/data'
import { useApp } from '../store/AppContext'
import { ChevronRightIcon } from './Icon'

export function Breadcrumbs({ nodeId }: { nodeId: string | null }): JSX.Element {
  const { data, t, navigate } = useApp()
  const path = nodePath(data, nodeId)

  return (
    <nav
      aria-label={t('workspace')}
      className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap"
    >
      <button
        type="button"
        className="shrink-0 px-1 text-[0.7rem] font-medium tracking-[0.01em] text-muted transition-colors hover:text-ink"
        onClick={() => navigate(null)}
      >
        {t('workspace')}
      </button>
      {path.map((node, index) => {
        const current = index === path.length - 1
        return (
          <Fragment key={node.id}>
            <ChevronRightIcon size={12} className="flip-rtl shrink-0 text-faint" />
            {current ? (
              <span
                aria-current="page"
                className="max-w-[18rem] truncate px-1 text-[0.7rem] font-medium text-ink"
                title={node.title}
              >
                {node.title}
              </span>
            ) : (
              <button
                type="button"
                className="max-w-[14rem] truncate px-1 text-[0.7rem] text-muted transition-colors hover:text-ink"
                onClick={() => navigate(node.id)}
                title={node.title}
              >
                {node.title}
              </button>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}

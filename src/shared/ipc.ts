export const IPC = {
  load: 'leaf:load',
  save: 'leaf:save',
  saveSync: 'leaf:save-sync',
  exportData: 'leaf:export',
  importData: 'leaf:import',
  commitImport: 'leaf:commit-import',
  cancelImport: 'leaf:cancel-import',
  dataPath: 'leaf:data-path',
  appearance: 'leaf:appearance'
} as const

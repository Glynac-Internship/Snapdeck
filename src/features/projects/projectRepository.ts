import { openDatabase, readRequest, transactionDone } from '../../lib/db'
import type { Asset, Project } from '../../types/document'

type SavedAsset = { key: string; asset: Asset }

function assetKey(projectId: string, assetId: string) {
  return `${projectId}/${assetId}`
}

function assetIds(project: Project) {
  return [...new Set([...project.layers, ...(project.baseline?.layers ?? [])]
    .flatMap((layer) => layer.type === 'image' ? [layer.assetId] : []))]
}

export async function listProjects(): Promise<Project[]> {
  const db = await openDatabase()
  try {
    const projects: Project[] = await readRequest(db.transaction('projects').objectStore('projects').getAll())
    return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } finally {
    db.close()
  }
}

export async function saveProject(project: Project, assets: ReadonlyMap<string, { asset: Asset }>) {
  const records = assetIds(project).map((id) => {
    const image = assets.get(id)
    if (!image) throw new Error('An original image is missing.')
    return { key: assetKey(project.id, id), asset: image.asset }
  })
  const db = await openDatabase()
  try {
    const transaction = db.transaction(['projects', 'assets'], 'readwrite')
    const completed = transactionDone(transaction)
    const store = transaction.objectStore('assets')
    const retained = new Set(records.map(({ key }) => key))
    const cursor = store.openKeyCursor(IDBKeyRange.bound(`${project.id}/`, `${project.id}/\uffff`))
    cursor.onsuccess = () => {
      const entry = cursor.result
      if (!entry) return
      if (!retained.has(String(entry.primaryKey))) store.delete(entry.primaryKey)
      entry.continue()
    }
    for (const record of records) store.put(record)
    transaction.objectStore('projects').put(project)
    await completed
  } finally {
    db.close()
  }
}

export async function openProject(id: string) {
  const db = await openDatabase()
  try {
    const transaction = db.transaction(['projects', 'assets'])
    return await new Promise<{ project: Project; assets: Asset[] }>((resolve, reject) => {
      const request = transaction.objectStore('projects').get(id)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const project: Project | undefined = request.result
        if (!project || project.schemaVersion !== 1) {
          reject(new Error('This saved project cannot be opened.'))
          return
        }
        const store = transaction.objectStore('assets')
        const requests = assetIds(project).map((assetId): Promise<SavedAsset | undefined> =>
          readRequest(store.get(assetKey(id, assetId))))
        Promise.all(requests).then((records) => {
          const assets = records.flatMap((record) => record ? [record.asset] : [])
          if (assets.length !== records.length) throw new Error('A saved original image is missing.')
          resolve({ project, assets })
        }).catch(reject)
      }
    })
  } finally {
    db.close()
  }
}

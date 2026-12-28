import type { FileStore } from '../data/fileStore'

export function memoryFiles(saved = new Map<string, ArrayBuffer>()): FileStore {
  return {
    async upload(file, onProgress) {
      const id = `arquivo-${saved.size + 1}`
      saved.set(id, await file.arrayBuffer())
      onProgress(100)
      return id
    },
    async download(id) {
      return saved.get(id)!.slice(0)
    },
    async remove(id) {
      saved.delete(id)
    },
    clearCache: async () => {},
  }
}

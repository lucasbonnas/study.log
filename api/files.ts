import { handleFile } from '../server/fileService.js'

const handler = (request: Request) => handleFile(request, process.env)

export { handler as DELETE, handler as GET, handler as POST }

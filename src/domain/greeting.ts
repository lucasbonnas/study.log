export function greeting(name: string, hour: number): string {
  const text = hour < 5 || hour >= 18 ? 'Boa noite' : hour < 12 ? 'Bom dia' : 'Boa tarde'
  const firstName = name.trim().split(/\s+/)[0]
  return firstName ? `${text}, ${firstName}` : text
}

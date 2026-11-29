// "Save as PDF" in the browser proposes the page title as the file name,
// so we set the title just before printing: INV-26-27-00012_2026-11-07_Kumar
const clean = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '').replace(/-+/g, '-')

/** First 5 letters/digits of a customer's name. Empty for a walk-in or blank name. */
export function shortName(name?: string | null): string {
  if (!name) return ''
  const letters = name.replace(/[^A-Za-z0-9]/g, '')
  if (!letters || /^walkin/i.test(letters)) return ''
  return letters.slice(0, 5)
}

export function pdfName(docNo: string, date: string, name?: string | null): string {
  return [clean(docNo), date, shortName(name)].filter(Boolean).join('_')
}

/** Wait (max 3 s) until the pictures inside the printable area (logo) are decoded, so they are not missing on paper. */
async function imagesReady(): Promise<void> {
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('#print-root img'))
  if (imgs.length === 0) return
  await Promise.race([
    Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => undefined) : Promise.resolve()))),
    new Promise((r) => setTimeout(r, 3000)),
  ])
}

/**
 * Prints with the given page title, then puts the old title back.
 * IMPORTANT: on a laptop window.print() waits until the print window closes, but on a phone it returns at once
 * and the preview is drawn a moment later from the page. So the printable content must stay on the page until the
 * returned promise resolves (after the browser says it has finished printing, or after 2 minutes at the latest).
 */
export function printAs(title: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const old = document.title
    let done = false
    const finish = () => {
      if (done) return
      done = true
      document.title = old
      window.removeEventListener('afterprint', finish)
      resolve()
    }
    void imagesReady().then(() => {
      document.title = title
      window.addEventListener('afterprint', finish)
      window.print()
      setTimeout(finish, 120000) // safety net if the browser never fires afterprint
    })
  })
}

import { useEffect, useState } from 'react'
import { api } from '../api/client'

/** An image that needs the login token (a plain <img src> cannot send it). */
export default function AuthImage({ src, alt = '', style }: { src: string; alt?: string; style?: React.CSSProperties }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    let obj: string | null = null
    api.get<Blob>(src, { responseType: 'blob' }).then((r) => {
      if (!live) return
      obj = URL.createObjectURL(r.data)
      setUrl(obj)
    }).catch(() => undefined)
    return () => { live = false; if (obj) URL.revokeObjectURL(obj) }
  }, [src])
  return url ? <img src={url} alt={alt} style={style} /> : <div style={{ ...style, background: 'rgba(128,128,128,.2)' }} />
}

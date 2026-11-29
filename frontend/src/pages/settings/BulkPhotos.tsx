import { useRef, useState } from 'react'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import UploadIcon from '@mui/icons-material/UploadFile'
import { api, errorMessage } from '../../api/client'
import { uploadPhoto } from '../../utils/ImageResize'

/** Many photos at once. The file name is the part number: ABC-123.jpg (extra photos: ABC-123__2.jpg). */
export default function BulkPhotos() {
  const input = useRef<HTMLInputElement>(null)
  const [done, setDone] = useState(0)
  const [total, setTotal] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const run = async (files: File[]) => {
    setBusy(true); setDone(0); setTotal(files.length); setFailed([])
    const bad: string[] = []
    for (const f of files) {
      const part = f.name.replace(/\.[^.]+$/, '').replace(/__\d+$/, '').trim()
      try {
        await uploadPhoto(`/product-images/by-part?partNumber=${encodeURIComponent(part)}`, f, (u, form) => api.post(u, form))
      } catch (e) {
        bad.push(`${f.name}: ${e instanceof Error && !('response' in e) ? e.message : errorMessage(e)}`)
      }
      setDone((d) => d + 1)
    }
    setFailed(bad); setBusy(false)
  }

  return (
    <Box sx={{ gridColumn: '1 / -1', mt: 1 }}>
      <Typography variant="subtitle2">Upload many photos at once</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Name each photo with its part number, for example <b>JCB-1234.jpg</b>. A second photo of the same part:
        <b> JCB-1234__2.jpg</b>. A file name cannot contain a slash, so for a part like <b>320/04134</b> name the file
        <b> 320-04134.jpg</b> (a Mac shows it as 320:04134, that works too). Capital letters and symbols like - / : _ are
        ignored when matching. Photos are shrunk before upload.
      </Typography>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden
        onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void run(fs) }} />
      <Button variant="outlined" startIcon={<UploadIcon />} disabled={busy} onClick={() => input.current?.click()}>
        Choose photos
      </Button>
      {busy && <Box sx={{ mt: 1 }}><LinearProgress variant="determinate" value={total ? (done / total) * 100 : 0} />
        <Typography variant="caption">{done} of {total}</Typography></Box>}
      {!busy && total > 0 && (
        <Alert severity={failed.length ? 'warning' : 'success'} sx={{ mt: 1 }}>
          {total - failed.length} of {total} photos added.
          {failed.map((f) => <div key={f}>{f}</div>)}
        </Alert>
      )}
    </Box>
  )
}

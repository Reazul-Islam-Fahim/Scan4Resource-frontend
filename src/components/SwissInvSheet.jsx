import { useMemo, useState } from 'react'
import useAuth from '../hooks/useAuth'
import { plural } from '../lib/format'
import { downloadBlob } from '../lib/pdf'
import { ACCESS_OPTIONS, buildSwissInv, detailErrors, loadDetails, missingDetails, storeDetails } from '../lib/swissInv'
import Sheet from './Sheet'

const ACCESS_LABELS = { good: 'Good: a van or a lift can get there', poor: 'Poor: no van access and no lift' }

/** Asks for what a scan cannot know (building, contacts, room, dates), then downloads the Swiss-Inv Excel file. */
export default function SwissInvSheet({ items, job, scanId, title, onClose, onDone }) {
  const auth = useAuth()
  const user = auth.user
  const [details, setDetails] = useState(() => loadDetails(user, scanId))
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const errors = useMemo(() => detailErrors(details), [details])
  const missing = missingDetails(details).length
  const invalid = Object.keys(errors).length > 0

  const set = (key, value) => {
    const next = { ...details, [key]: value }
    setDetails(next)
    storeDetails(next, user, scanId)
  }

  const download = async () => {
    setBusy(true)
    setFailed(false)
    try {
      const file = await buildSwissInv(items, details, { title, job })
      downloadBlob(file.blob, file.name)
      onDone()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  const field = (key, label, props = {}) => (
    <div className="field">
      <label htmlFor={`swiss-inv-${key}`}>{label}</label>
      <input
        id={`swiss-inv-${key}`}
        className={`input${errors[key] ? ' is-invalid' : ''}`}
        value={details[key]}
        onChange={(event) => set(key, event.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `swiss-inv-${key}-error` : undefined}
        {...props}
      />
      {errors[key] && (
        <span id={`swiss-inv-${key}-error`} className="field-error">
          {errors[key]}
        </span>
      )}
    </div>
  )

  return (
    <Sheet
      title="Swiss-Inv export"
      onClose={onClose}
      footer={
        <div className="swiss-inv-foot">
          <p className={failed ? 'field-error' : 'field-hint'} role="status">
            {failed
              ? 'The Excel file could not be created. Try again.'
              : invalid
                ? 'Correct the fields marked in red first.'
                : missing
                  ? `${plural(missing, 'required field')} still empty. You can download now: they are yellow in the file.`
                  : 'All building details are filled in.'}
          </p>
          <button type="button" className="btn btn-primary btn-block" onClick={download} disabled={busy || invalid}>
            {busy ? 'Creating the Excel file…' : 'Download Excel file'}
          </button>
        </div>
      }
    >
      <div className="swiss-inv-form">
        <p className="sheet-note">The scan fills in the parts. Add what it cannot know. Your answers are remembered on this device.</p>

        <fieldset>
          <legend>This scan</legend>
          <div className="editor-grid">
            {field('room', 'Room', { placeholder: '114' })}
            {field('floor', 'Floor', { placeholder: '2.OG' })}
            {field('availableFrom', 'Available from', { type: 'date' })}
            {field('availableUntil', 'Available until', { type: 'date' })}
          </div>
        </fieldset>

        <fieldset>
          <legend>Building</legend>
          <div className="editor-grid">
            {field('street', 'Street')}
            {field('houseNumber', 'House number')}
            {field('zip', 'Postcode', { inputMode: 'numeric' })}
            {field('city', 'City')}
            {field('egrid', 'Plot number (EGRID)', { placeholder: 'CH579178879912' })}
            {field('egid', 'Building number (EGID)', { placeholder: '302061460', inputMode: 'numeric' })}
          </div>
          <p className="field-hint">
            Find both numbers by searching the address on{' '}
            <a href="https://map.geo.admin.ch" target="_blank" rel="noreferrer">
              map.geo.admin.ch
            </a>
            .
          </p>
          <label className="field">
            <span>Access</span>
            <select className="input" value={details.access} onChange={(event) => set('access', event.target.value)}>
              <option value="">Choose</option>
              {ACCESS_OPTIONS.map(([key]) => (
                <option key={key} value={key}>
                  {ACCESS_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
        </fieldset>

        {[
          ['client', 'Owner or client'],
          ['auditor', 'Person who did the scan'],
        ].map(([who, legend]) => (
          <fieldset key={who}>
            <legend>{legend}</legend>
            {field(`${who}Name`, 'Name')}
            <div className="editor-grid">
              {field(`${who}Email`, 'Email', { type: 'email' })}
              {field(`${who}Phone`, 'Phone', { type: 'tel' })}
            </div>
          </fieldset>
        ))}
      </div>
    </Sheet>
  )
}

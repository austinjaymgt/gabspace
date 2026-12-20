import { useEffect, useRef } from 'react'

// Opens one specific record when a page is reached from elsewhere (e.g. an
// Orbi alert's "View invoice"). `target` is { id, nonce } from App's
// openRecord, or null. Waits until the record shows up in `items`, then
// calls onOpen(record) once per nonce, so backing out of the record doesn't
// reopen it while opening the same alert again does.
export function useOpenTarget(target, items, onOpen) {
  const handledRef = useRef(null)
  const onOpenRef = useRef(onOpen)
  useEffect(() => { onOpenRef.current = onOpen })

  useEffect(() => {
    if (!target || handledRef.current === target.nonce) return
    const match = (items || []).find(r => r.id === target.id)
    if (!match) return
    handledRef.current = target.nonce
    queueMicrotask(() => onOpenRef.current(match))
  }, [target, items])
}

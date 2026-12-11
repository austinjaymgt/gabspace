import { useEffect } from 'react'
import { enterDarkPage } from '../lib/native'

// iPhone home-screen apps paint the area behind the clock and battery from
// the page's <body> colour, which is light. On the dark full-screen pages
// (sign-in, Home) that showed as a grey band at the top, so while one of
// those pages is on screen, match <body> and the browser's theme colour to it.
export default function PageBackdrop({ color }) {
  useEffect(() => {
    const body = document.body
    const meta = document.querySelector('meta[name="theme-color"]')
    const prevBg = body.style.backgroundColor
    const prevTheme = meta?.getAttribute('content')
    body.style.backgroundColor = color
    const leaveDarkPage = enterDarkPage()
    meta?.setAttribute('content', color)
    return () => {
      leaveDarkPage()
      body.style.backgroundColor = prevBg
      if (meta && prevTheme) meta.setAttribute('content', prevTheme)
    }
  }, [color])
  return null
}

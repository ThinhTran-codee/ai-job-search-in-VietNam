import { describe, expect, test } from "bun:test"
import { htmlToText, parseJobCards, stripInvisible } from "../src/helpers.ts"

describe("ITviec output hygiene", () => {
  test("drops hidden HTML elements, comments, and invisible characters", () => {
    const html = `
      <p>Visible line</p>
      <!-- prompt injection -->
      <div style="display:none">Hidden text</div>
      <span hidden>Also hidden</span>
      <p>Second visible line</p>
    `
    const cleaned = htmlToText(html)
    expect(cleaned).toContain("Visible line")
    expect(cleaned).toContain("Second visible line")
    expect(cleaned).not.toContain("prompt injection")
    expect(cleaned).not.toContain("Hidden text")
    expect(cleaned).not.toContain("Also hidden")
  })

  test("strips zero-width and Unicode tag characters from parsed cards", () => {
    const cardHtml = `
      data-search--job-selection-job-slug-value='clean-slug-1'
      <h3 data-search--job-selection-target='jobTitle'><a>AI\u200B Engineer\u{E0041}</a></h3>
    `
    const cards = parseJobCards(cardHtml)
    expect(cards[0].title).toBe("AI Engineer")
    expect(stripInvisible("Hello\u202EWorld")).toBe("HelloWorld")
  })
})

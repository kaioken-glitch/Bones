import { marked } from 'marked'

// Configure marked for security and styling
marked.setOptions({
  headerIds: false,
  mangle: false,
  breaks: true, // Convert line breaks to <br>
  gfm: true, // GitHub Flavored Markdown
  sanitize: false, // We'll use DOMPurify if needed
})

// Custom renderer to add CSS classes
const renderer = new marked.Renderer()

// Customize heading rendering
renderer.heading = function(text, level) {
  const sizes = {
    1: 'text-xl font-bold text-white mt-4 mb-2',
    2: 'text-lg font-semibold text-white mt-3 mb-2',
    3: 'text-base font-medium text-white mt-2 mb-1',
    4: 'text-sm font-medium text-gray-200 mt-2 mb-1',
    5: 'text-sm font-medium text-gray-300 mt-1 mb-1',
    6: 'text-xs font-medium text-gray-400 mt-1 mb-1'
  }
  
  return `<h${level} class="${sizes[level] || sizes[6]}">${text}</h${level}>`
}

// Customize paragraph rendering
renderer.paragraph = function(text) {
  return `<p class="text-gray-300 mb-2 leading-relaxed">${text}</p>`
}

// Customize link rendering
renderer.link = function(href, title, text) {
  const titleAttr = title ? ` title="${title}"` : ''
  return `<a href="${href}"${titleAttr} target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:text-blue-300 underline">${text}</a>`
}

// Customize strong/bold rendering
renderer.strong = function(text) {
  return `<strong class="font-semibold text-white">${text}</strong>`
}

// Customize emphasis/italic rendering
renderer.em = function(text) {
  return `<em class="italic text-gray-200">${text}</em>`
}

// Customize code rendering
renderer.code = function(code, language) {
  return `<pre class="bg-gray-800 border border-gray-600 rounded p-2 my-2 overflow-x-auto"><code class="text-green-400 text-sm">${code}</code></pre>`
}

renderer.codespan = function(code) {
  return `<code class="bg-gray-800 text-green-400 px-1 py-0.5 rounded text-sm">${code}</code>`
}

// Customize list rendering
renderer.list = function(body, ordered) {
  const tag = ordered ? 'ol' : 'ul'
  const classes = ordered ? 'list-decimal list-inside' : 'list-disc list-inside'
  return `<${tag} class="${classes} text-gray-300 my-2 space-y-1">${body}</${tag}>`
}

renderer.listitem = function(text) {
  return `<li class="text-gray-300">${text}</li>`
}

// Customize blockquote rendering
renderer.blockquote = function(quote) {
  return `<blockquote class="border-l-4 border-blue-500 pl-4 py-2 my-2 bg-blue-500/5 text-gray-300 italic">${quote}</blockquote>`
}

marked.use({ renderer })

/**
 * Parse markdown text to HTML with custom styling
 * @param {string} markdown - The markdown text to parse
 * @returns {string} - The HTML string with Tailwind classes
 */
export function parseMarkdown(markdown) {
  if (!markdown) {
    return ''
  }
  
  // Handle case where markdown might be an object
  if (typeof markdown === 'object') {
    console.warn('parseMarkdown received an object instead of string:', markdown)
    // Try to extract string content from object
    if (markdown.content) {
      markdown = markdown.content
    } else if (markdown.toString && typeof markdown.toString === 'function') {
      markdown = markdown.toString()
    } else {
      return '<p class="text-red-400">Content formatting error</p>'
    }
  }
  
  if (typeof markdown !== 'string') {
    console.warn('parseMarkdown received non-string input:', typeof markdown, markdown)
    return `<p class="text-gray-300">${String(markdown || '')}</p>`
  }
  
  try {
    return marked.parse(markdown.trim())
  } catch (error) {
    console.error('Error parsing markdown:', error)
    // Fallback to simple HTML with line breaks
    return `<p class="text-gray-300">${markdown.replace(/\n/g, '<br>')}</p>`
  }
}

/**
 * Simple markdown preview for forms - shows basic formatting
 * @param {string} markdown - The markdown text to preview
 * @returns {string} - Simple HTML preview
 */
export function previewMarkdown(markdown) {
  if (!markdown || typeof markdown !== 'string') {
    return ''
  }
  
  // Simple regex-based preview for forms (faster than full parsing)
  return markdown
    .replace(/^### (.*$)/gm, '<h3 class="text-base font-medium text-white">$1</h3>')
    .replace(/^## (.*$)/gm, '<h2 class="text-lg font-semibold text-white">$1</h2>')
    .replace(/^# (.*$)/gm, '<h1 class="text-xl font-bold text-white">$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-white">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="italic text-gray-200">$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-400 underline">$1</a>')
    .replace(/\n/g, '<br>')
}
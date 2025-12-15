# Canvas Drag & Drop Debug Guide

## Issue: Elements can't be dragged or added to the canvas

### Quick Debug Steps:

1. **Check Browser Console**
   - Open Developer Tools (F12)
   - Go to Console tab
   - Look for any JavaScript errors
   - Try dragging an element and watch for console logs

2. **Verify Elements Panel**
   - Check if elements in the left sidebar have `draggable="true"` attribute
   - Try clicking an element instead of dragging (should add to canvas)

3. **Check Canvas Drop Area**
   - The canvas should accept drops
   - Look for `onDrop` and `onDragOver` handlers
   - Canvas should prevent default on `dragover` events

4. **Debug Steps in Browser:**

```javascript
// In browser console, check if elements are draggable:
document.querySelectorAll('[draggable="true"]').length

// Check if canvas has drop handlers:
document.querySelector('[class*="canvas"]')

// Test drag data:
// (Try this when dragging an element)
```

## Expected Behavior:

1. **Elements Panel (Left Sidebar):**
   - Elements should be draggable
   - Should show drag cursor when hovering
   - Should set drag data when dragging starts

2. **Canvas Area:**
   - Should accept drops
   - Should show drop feedback
   - Should create new elements when dropped

3. **Console Logs:**
   - "Element drag started: [elementType] [elementData]"
   - Canvas drop events
   - New element creation logs

## Common Issues:

1. **Missing drag handlers** - Elements not draggable
2. **Canvas not accepting drops** - Missing onDrop/onDragOver
3. **CSS pointer-events** - CSS preventing interactions
4. **Z-index issues** - Elements overlapping drop zones

## Files to Check:

- `/resources/js/components/page-builder-components/ElementsPanelAdvanced.tsx` - Drag source
- `/resources/js/components/page-builder-components/AdvancedCanvas.tsx` - Drop target
- `/resources/js/pages/Customize/cms-content-pages.tsx` - Event handlers
- `/resources/js/layouts/page-builder-layout.tsx` - Layout and props

## Quick Test:

1. Open page builder
2. Open browser console
3. Try dragging an element
4. Check for console messages
5. Try clicking an element (alternative to dragging)

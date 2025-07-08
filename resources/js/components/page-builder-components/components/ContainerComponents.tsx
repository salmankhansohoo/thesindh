import { 
  Container, 
  Layers, 
  Grid3X3, 
  Columns, 
  Rows,
  Square,
  RectangleHorizontal,
  Box,
  Layout
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const containerComponents: ComponentElement[] = [
  {
    id: 'container',
    name: 'Container',
    icon: Container,
    category: 'Layout Containers',
    description: 'Main container for organizing content',
    isStructural: true,
    defaultContent: {
      direction: 'vertical', // vertical, horizontal
      gap: '0px',
      allowDropping: true,
      minHeight: '100px',
      sections: []
    },
    defaultSettings: {
      // Layout Settings
      display: 'block', // block, flex, grid, inline-block, inline-flex, inline-grid
      flexDirection: 'column', // row, column, row-reverse, column-reverse
      flexWrap: 'nowrap', // nowrap, wrap, wrap-reverse
      justifyContent: 'flex-start', // flex-start, flex-end, center, space-between, space-around, space-evenly
      alignItems: 'stretch', // stretch, flex-start, flex-end, center, baseline
      alignContent: 'stretch', // stretch, flex-start, flex-end, center, space-between, space-around, space-evenly
      gap: '0px',
      
      // Grid Settings
      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
      gridTemplateRows: 'auto',
      gridGap: '1rem',
      gridAutoFlow: 'row', // row, column, dense, row dense, column dense
      
      // Box Model
      width: '100%',
      maxWidth: '1200px',
      minWidth: '0px',
      height: 'auto',
      minHeight: '100px',
      maxHeight: 'none',
      
      // Spacing
      margin: { top: 0, right: 'auto', bottom: 0, left: 'auto' },
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      
      // Background
      backgroundColor: 'transparent',
      backgroundImage: '',
      backgroundSize: 'cover', // cover, contain, auto
      backgroundPosition: 'center center',
      backgroundRepeat: 'no-repeat', // repeat, no-repeat, repeat-x, repeat-y
      backgroundAttachment: 'scroll', // scroll, fixed, local
      
      // Border
      border: { width: 0, style: 'solid', color: '#000000' },
      borderRadius: '0px',
      boxShadow: 'none',
      
      // Position
      position: 'relative', // static, relative, absolute, fixed, sticky
      top: 'auto',
      right: 'auto',
      bottom: 'auto',
      left: 'auto',
      zIndex: 'auto',
      
      // Overflow
      overflow: 'visible', // visible, hidden, scroll, auto
      overflowX: 'visible',
      overflowY: 'visible',
      
      // Responsive
      mobileDisplay: 'block',
      tabletDisplay: 'block',
      desktopDisplay: 'block',
      
      // Advanced
      opacity: 1,
      transform: '',
      transition: 'all 0.3s ease',
      cursor: 'default'
    }
  },
  {
    id: 'section',
    name: 'Section',
    icon: Layers,
    category: 'Layout Containers',
    description: 'Section within a container',
    isStructural: true,
    defaultContent: {
      direction: 'vertical',
      gap: '0px',
      allowDropping: true,
      elements: []
    },
    defaultSettings: {
      // Layout Settings
      display: 'block',
      flexDirection: 'column',
      flexWrap: 'nowrap',
      justifyContent: 'flex-start',
      alignItems: 'stretch',
      alignContent: 'stretch',
      gap: '0px',
      flex: '1', // flex grow
      
      // Grid Settings
      gridTemplateColumns: '1fr',
      gridTemplateRows: 'auto',
      gridGap: '1rem',
      gridColumn: 'auto',
      gridRow: 'auto',
      
      // Box Model
      width: '100%',
      maxWidth: 'none',
      minWidth: '0px',
      height: 'auto',
      minHeight: '50px',
      maxHeight: 'none',
      
      // Spacing
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 15, right: 15, bottom: 15, left: 15 },
      
      // Background
      backgroundColor: 'transparent',
      backgroundImage: '',
      backgroundSize: 'cover',
      backgroundPosition: 'center center',
      backgroundRepeat: 'no-repeat',
      backgroundAttachment: 'scroll',
      
      // Border
      border: { width: 0, style: 'solid', color: '#000000' },
      borderRadius: '0px',
      boxShadow: 'none',
      
      // Position
      position: 'relative',
      top: 'auto',
      right: 'auto',
      bottom: 'auto',
      left: 'auto',
      zIndex: 'auto',
      
      // Overflow
      overflow: 'visible',
      overflowX: 'visible',
      overflowY: 'visible',
      
      // Responsive
      mobileDisplay: 'block',
      tabletDisplay: 'block',
      desktopDisplay: 'block',
      
      // Advanced
      opacity: 1,
      transform: '',
      transition: 'all 0.3s ease',
      cursor: 'default'
    }
  },
  {
    id: 'row',
    name: 'Row',
    icon: Rows,
    category: 'Layout Containers',
    description: 'Horizontal row layout',
    isStructural: true,
    defaultContent: {
      columns: 2,
      columnSizes: ['50%', '50%'],
      gap: '20px',
      sections: []
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
      alignItems: 'stretch',
      gap: '20px',
      
      width: '100%',
      minHeight: '50px',
      
      margin: { top: 0, right: 0, bottom: 20, left: 0 },
      padding: { top: 0, right: 0, bottom: 0, left: 0 },
      
      backgroundColor: 'transparent',
      borderRadius: '0px',
      
      // Responsive behavior
      mobileDirection: 'column', // column, row
      tabletDirection: 'row',
      desktopDirection: 'row',
      
      mobileGap: '10px',
      tabletGap: '15px',
      desktopGap: '20px'
    }
  },
  {
    id: 'column',
    name: 'Column',
    icon: Columns,
    category: 'Layout Containers',
    description: 'Column within a row',
    isStructural: true,
    defaultContent: {
      width: 'auto',
      elements: []
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'column',
      flex: '1',
      
      width: 'auto',
      minHeight: '50px',
      
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 15, right: 15, bottom: 15, left: 15 },
      
      backgroundColor: 'transparent',
      border: { width: 0, style: 'solid', color: '#000000' },
      borderRadius: '0px',
      
      // Column specific
      flexBasis: 'auto', // auto, or specific width
      flexGrow: 1,
      flexShrink: 1,
      order: 0,
      
      // Responsive widths
      mobileWidth: '100%',
      tabletWidth: '50%',
      desktopWidth: 'auto'
    }
  },
  {
    id: 'grid-container',
    name: 'Grid Container',
    icon: Grid3X3,
    category: 'Grid Systems',
    description: 'CSS Grid layout container',
    isStructural: true,
    defaultContent: {
      columns: 3,
      rows: 2,
      items: []
    },
    defaultSettings: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gridTemplateRows: 'repeat(2, minmax(100px, auto))',
      gap: '20px',
      gridAutoFlow: 'row',
      
      width: '100%',
      minHeight: '200px',
      
      margin: { top: 0, right: 0, bottom: 20, left: 0 },
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      
      backgroundColor: 'transparent',
      borderRadius: '0px',
      
      // Grid specific
      justifyItems: 'stretch', // stretch, start, end, center
      alignItems: 'stretch',
      justifyContent: 'stretch', // stretch, start, end, center, space-between, space-around, space-evenly
      alignContent: 'stretch',
      
      // Responsive
      mobileColumns: 1,
      tabletColumns: 2,
      desktopColumns: 3,
      
      mobileGap: '10px',
      tabletGap: '15px',
      desktopGap: '20px'
    }
  },
  {
    id: 'grid-item',
    name: 'Grid Item',
    icon: Square,
    category: 'Grid Systems',
    description: 'Item within a grid container',
    isStructural: true,
    defaultContent: {
      elements: []
    },
    defaultSettings: {
      display: 'block',
      
      // Grid positioning
      gridColumn: 'auto',
      gridRow: 'auto',
      gridColumnStart: 'auto',
      gridColumnEnd: 'auto',
      gridRowStart: 'auto',
      gridRowEnd: 'auto',
      
      // Alignment within grid cell
      justifySelf: 'stretch', // stretch, start, end, center
      alignSelf: 'stretch',
      
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 15, right: 15, bottom: 15, left: 15 },
      
      backgroundColor: 'transparent',
      border: { width: 0, style: 'solid', color: '#000000' },
      borderRadius: '0px',
      
      minHeight: '50px',
      order: 0
    }
  },
  {
    id: 'flex-container',
    name: 'Flex Container',
    icon: Layout,
    category: 'Flex Layout',
    description: 'Flexbox layout container',
    isStructural: true,
    defaultContent: {
      items: []
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-start',
      alignItems: 'stretch',
      alignContent: 'stretch',
      gap: '15px',
      
      width: '100%',
      minHeight: '100px',
      
      margin: { top: 0, right: 0, bottom: 20, left: 0 },
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      
      backgroundColor: 'transparent',
      borderRadius: '0px',
      
      // Responsive
      mobileDirection: 'column',
      tabletDirection: 'row',
      desktopDirection: 'row',
      
      mobileJustifyContent: 'flex-start',
      tabletJustifyContent: 'flex-start',
      desktopJustifyContent: 'flex-start'
    }
  },
  {
    id: 'flex-item',
    name: 'Flex Item',
    icon: RectangleHorizontal,
    category: 'Flex Layout',
    description: 'Item within a flex container',
    isStructural: true,
    defaultContent: {
      elements: []
    },
    defaultSettings: {
      display: 'block',
      
      flex: '1', // shorthand for flex-grow, flex-shrink, flex-basis
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: 'auto',
      
      alignSelf: 'auto', // auto, stretch, flex-start, flex-end, center, baseline
      order: 0,
      
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 15, right: 15, bottom: 15, left: 15 },
      
      backgroundColor: 'transparent',
      border: { width: 0, style: 'solid', color: '#000000' },
      borderRadius: '0px',
      
      minHeight: '50px',
      minWidth: '0px'
    }
  },
  {
    id: 'inner-container',
    name: 'Inner Container',
    icon: Box,
    category: 'Layout Containers',
    description: 'Nested container for complex layouts',
    isStructural: true,
    defaultContent: {
      direction: 'vertical',
      sections: []
    },
    defaultSettings: {
      display: 'block',
      
      width: '100%',
      maxWidth: '100%',
      minHeight: '50px',
      
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 10, right: 10, bottom: 10, left: 10 },
      
      backgroundColor: 'transparent',
      border: { width: 1, style: 'dashed', color: '#e5e7eb' },
      borderRadius: '4px',
      
      position: 'relative',
      overflow: 'visible'
    }
  }
];

export default containerComponents;

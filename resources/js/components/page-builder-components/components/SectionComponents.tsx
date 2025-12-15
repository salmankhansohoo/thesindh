import {
  Layout,
  Layers,
  Container,
  Columns,
  Rows,
  Grid3X3,
  AlignJustify,
  Box,
  Maximize,
  Minimize,
  Square,
  Circle,
  Divide,
  SplitSquareHorizontal,
  SplitSquareVertical,
  PanelTop,
  PanelBottom,
  PanelLeft,
  PanelRight,
  RectangleHorizontal,
  RectangleVertical
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const sectionComponents: ComponentElement[] = [
  {
    id: 'section',
    name: 'Section',
    icon: Layout,
    category: 'Structure',
    description: 'Main content section',
    isPro: false,
    defaultContent: {
      structure: '100',
      gap: '20px',
      minHeight: 'auto',
      tag: 'section'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 60, right: 20, bottom: 60, left: 20 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      maxWidth: '1200px',
      width: '100%',
      display: 'block',
      position: 'relative'
    }
  },
  {
    id: 'container',
    name: 'Container',
    icon: Box,
    category: 'Structure',
    description: 'Content container',
    isPro: false,
    defaultContent: {
      layout: 'boxed', // boxed, full-width
      contentWidth: '1200px',
      tag: 'div'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      margin: { top: 0, right: 'auto', bottom: 0, left: 'auto' },
      maxWidth: '1200px',
      width: '100%',
      display: 'block',
      position: 'relative'
    }
  },
  {
    id: 'column',
    name: 'Column',
    icon: RectangleVertical,
    category: 'Structure',
    description: 'Content column',
    isPro: false,
    defaultContent: {
      width: '100%',
      tag: 'div'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 10, right: 10, bottom: 10, left: 10 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      display: 'block',
      position: 'relative',
      flex: '1'
    }
  },
  {
    id: 'inner-section',
    name: 'Inner Section',
    icon: Layers,
    category: 'Structure',
    description: 'Nested section',
    isPro: false,
    defaultContent: {
      structure: '100',
      gap: '20px',
      tag: 'div'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 20, right: 0, bottom: 20, left: 0 },
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      width: '100%',
      display: 'block',
      position: 'relative'
    }
  },
  // Column layouts
  {
    id: 'one-column',
    name: '1 Column',
    icon: RectangleVertical,
    category: 'Columns',
    description: 'Single column layout',
    isPro: false,
    defaultContent: {
      columns: 1,
      structure: '100',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'two-columns',
    name: '2 Columns',
    icon: Columns,
    category: 'Columns',
    description: 'Two column layout',
    isPro: false,
    defaultContent: {
      columns: 2,
      structure: '50-50',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'three-columns',
    name: '3 Columns',
    icon: Grid3X3,
    category: 'Columns',
    description: 'Three column layout',
    isPro: false,
    defaultContent: {
      columns: 3,
      structure: '33-33-33',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'four-columns',
    name: '4 Columns',
    icon: AlignJustify,
    category: 'Columns',
    description: 'Four column layout',
    isPro: false,
    defaultContent: {
      columns: 4,
      structure: '25-25-25-25',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'two-columns-66-33',
    name: '2/3 + 1/3',
    icon: SplitSquareHorizontal,
    category: 'Columns',
    description: 'Two columns (66% + 33%)',
    isPro: false,
    defaultContent: {
      columns: 2,
      structure: '66-33',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'two-columns-33-66',
    name: '1/3 + 2/3',
    icon: SplitSquareHorizontal,
    category: 'Columns',
    description: 'Two columns (33% + 66%)',
    isPro: false,
    defaultContent: {
      columns: 2,
      structure: '33-66',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'two-columns-25-75',
    name: '1/4 + 3/4',
    icon: SplitSquareHorizontal,
    category: 'Columns',
    description: 'Two columns (25% + 75%)',
    isPro: false,
    defaultContent: {
      columns: 2,
      structure: '25-75',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  {
    id: 'two-columns-75-25',
    name: '3/4 + 1/4',
    icon: SplitSquareHorizontal,
    category: 'Columns',
    description: 'Two columns (75% + 25%)',
    isPro: false,
    defaultContent: {
      columns: 2,
      structure: '75-25',
      gap: '20px'
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      width: '100%',
      gap: '20px'
    }
  },
  // Specialty sections
  {
    id: 'header-section',
    name: 'Header Section',
    icon: PanelTop,
    category: 'Specialty',
    description: 'Site header section',
    isPro: false,
    defaultContent: {
      sticky: false,
      transparent: false,
      shrinkOnScroll: false,
      tag: 'header'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      position: 'relative',
      zIndex: 1000,
      width: '100%',
      borderBottom: '1px solid #e5e7eb'
    }
  },
  {
    id: 'footer-section',
    name: 'Footer Section',
    icon: PanelBottom,
    category: 'Specialty',
    description: 'Site footer section',
    isPro: false,
    defaultContent: {
      tag: 'footer'
    },
    defaultSettings: {
      backgroundColor: '#f9fafb',
      padding: { top: 40, right: 20, bottom: 40, left: 20 },
      marginTop: 'auto',
      width: '100%',
      borderTop: '1px solid #e5e7eb'
    }
  },
  {
    id: 'hero-section',
    name: 'Hero Section',
    icon: Maximize,
    category: 'Specialty',
    description: 'Hero/banner section',
    isPro: false,
    defaultContent: {
      height: 'viewport', // viewport, custom, auto
      overlay: false,
      parallax: false,
      tag: 'section'
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      padding: { top: 100, right: 20, bottom: 100, left: 20 },
      minHeight: '500px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      position: 'relative'
    }
  },
  {
    id: 'sidebar-section',
    name: 'Sidebar Section',
    icon: PanelLeft,
    category: 'Specialty',
    description: 'Sidebar content area',
    isPro: false,
    defaultContent: {
      position: 'left', // left, right
      width: '300px',
      sticky: false,
      tag: 'aside'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 20, right: 20, bottom: 20, left: 20 },
      width: '300px',
      minHeight: '100vh',
      borderRight: '1px solid #e5e7eb'
    }
  },
  {
    id: 'content-area',
    name: 'Content Area',
    icon: Square,
    category: 'Specialty',
    description: 'Main content area',
    isPro: false,
    defaultContent: {
      tag: 'main'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      padding: { top: 40, right: 20, bottom: 40, left: 20 },
      flex: 1,
      minHeight: '400px'
    }
  },
  {
    id: 'full-width-section',
    name: 'Full Width Section',
    icon: RectangleHorizontal,
    category: 'Layout',
    description: 'Full browser width section',
    isPro: false,
    defaultContent: {
      tag: 'section'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 60, right: 0, bottom: 60, left: 0 },
      width: '100vw',
      marginLeft: 'calc(-50vw + 50%)',
      marginRight: 'calc(-50vw + 50%)',
      position: 'relative'
    }
  },
  {
    id: 'boxed-section',
    name: 'Boxed Section',
    icon: Square,
    category: 'Layout',
    description: 'Contained width section',
    isPro: false,
    defaultContent: {
      tag: 'section'
    },
    defaultSettings: {
      backgroundColor: 'transparent',
      padding: { top: 60, right: 20, bottom: 60, left: 20 },
      maxWidth: '1200px',
      margin: { top: 0, right: 'auto', bottom: 0, left: 'auto' },
      width: '100%'
    }
  },
  {
    id: 'grid-container',
    name: 'Grid Container',
    icon: Grid3X3,
    category: 'Layout',
    description: 'CSS Grid container',
    isPro: false,
    defaultContent: {
      columns: 3,
      rows: 'auto',
      gap: '20px'
    },
    defaultSettings: {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '20px',
      width: '100%'
    }
  },
  {
    id: 'flex-container',
    name: 'Flex Container',
    icon: AlignJustify,
    category: 'Layout',
    description: 'Flexbox container',
    isPro: false,
    defaultContent: {
      direction: 'row', // row, column
      wrap: 'nowrap', // nowrap, wrap
      justify: 'flex-start', // flex-start, center, flex-end, space-between, space-around
      align: 'stretch' // stretch, flex-start, center, flex-end
    },
    defaultSettings: {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      justifyContent: 'flex-start',
      alignItems: 'stretch',
      gap: '20px',
      width: '100%'
    }
  }
];

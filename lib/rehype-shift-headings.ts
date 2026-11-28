/**
 * Shifts markdown heading elements down by one level (h1 -> h2, h2 -> h3, ..., h5 -> h6)
 * so that the blog post title remains the single semantic <h1> on each page.
 */
interface HastNode {
  type?: string;
  tagName?: string;
  children?: HastNode[];
}

const HEADING_SHIFT_MAP: Record<string, string> = {
  h1: 'h2',
  h2: 'h3',
  h3: 'h4',
  h4: 'h5',
  h5: 'h6',
};

function walk(node: HastNode) {
  if (node.type === 'element' && node.tagName && HEADING_SHIFT_MAP[node.tagName]) {
    node.tagName = HEADING_SHIFT_MAP[node.tagName];
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      walk(child);
    }
  }
}

export default function rehypeShiftHeadings() {
  return (tree: HastNode) => {
    walk(tree);
  };
}

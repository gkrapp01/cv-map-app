# CV Knowledge Map

Interactive knowledge graph for Computer Vision lecture materials. Explore concepts, methods, architectures, and their relationships through a zoomable, pannable graph with drill-down navigation, full-text search, and exam mode.

## Quick Start

```bash
cd cv-map-app
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Features

- **Interactive Graph**: Zoom, pan, and click on concept nodes. Nodes are color-coded by type (Area, Method, Component, Architecture, Loss, etc.).
- **Drill-Down**: Click the +/- button on nodes to expand/collapse their building blocks and sub-concepts.
- **Detail Panel**: Click any node to see its explanation, key formulas, "why it matters", prerequisites, alternatives, and source references.
- **Search**: Instant full-text search across all concepts. Results show context snippets, source lectures, and related nodes.
- **Filters**: Filter by node type (Method, Component, Loss, etc.) or by topic/subdomain (Segmentation, Detection, etc.).
- **Exam Mode**: Toggle to reveal exam tips, common pitfalls, and key points for each concept.
- **Cross-Linked Explanations**: Keywords in explanations are clickable links that navigate to the referenced concept.

## How to Add/Refresh Materials

### Adding new concepts

Edit `src/data/knowledgeBase.ts`:

1. Add a new node to the `nodes` array:
```typescript
{
  id: "unique-id",
  title: "Display Name",
  type: "Method",  // Area | Task | Method | Component | Loss | Metric | Dataset | Trick | Architecture
  subdomain: "Segmentation",
  short_definition: "One sentence definition.",
  long_explanation: "2-6 sentences explaining the concept in detail.",
  formulas: ["key formula here"],  // optional
  why_it_matters: "Why this is important for understanding CV.",
  exam_tips: ["Tip 1", "Tip 2"],  // optional, shown in exam mode
  prerequisites: ["other-node-id"],
  related: ["related-node-id"],
  sources: ["Lecture X: Topic Name"],
  tags: ["tag1", "tag2"],
  synonyms: ["alternate name"],  // optional
}
```

2. Add edges to the `edges` array:
```typescript
{ source_id: "new-id", target_id: "parent-id", relation_type: "part-of" }
```

### Relation types
- `uses` - A uses B as a component
- `is-a` - A is a specific type of B
- `improves` - A improves upon B
- `alternative-to` - A and B serve similar purposes
- `prerequisite-for` - Understanding A is needed before B
- `part-of` - A is a building block of B
- `evaluates` - A evaluates/measures B
- `trains-with` - A is trained using B

### After editing
The app uses hot module replacement - save the file and changes appear immediately in the browser.

## Folder Structure

```
cv-map-app/
  src/
    data/
      knowledgeBase.ts    # All concepts, relationships, and metadata
    components/
      GraphView.tsx       # Main graph with React Flow
      ConceptNode.tsx     # Custom node component
      DetailPanel.tsx     # Right-side detail view
      SearchBar.tsx       # Full-text search with MiniSearch
      FilterBar.tsx       # Type and subdomain filters
    App.tsx               # Main app layout
    App.css               # App styles
```

## Coverage

The knowledge base covers all 12 lectures:

1. Image Filtering (convolution, Gaussian, median, padding)
2. Edge Detection (Sobel, Prewitt, Canny, NMS, gradients)
3. Interest Point Detection (Harris, LoG, DoG, scale invariance)
4. Feature Description (SIFT, RANSAC, image alignment)
5. Image Classification & CNNs (KNN, SVM, MLP, CNN, pooling, stride, dilation)
6. Image Segmentation (K-means, GMM, FCN, U-Net, DeepLabv3+, ASPP)
7. Object Detection (Faster R-CNN, RPN, SSD, anchor boxes)
8. CNN Architectures (VGG, ResNet, ViT, self-attention, ConvNeXt)
9. Training Strategies (self-supervised, contrastive learning, SimCLR, MAE)
10. Vision & Language (CLIP, zero-shot, DALL-E 2, multi-modal LLMs)
11. Motion Estimation (optical flow, Lucas-Kanade, tracking)
12. Camera Model (pinhole, calibration, homogeneous coordinates)

## Tech Stack

- React + TypeScript + Vite
- React Flow (@xyflow/react) for graph rendering
- MiniSearch for full-text search
- No external services required - runs 100% locally

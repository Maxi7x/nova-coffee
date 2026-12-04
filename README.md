# NOVA Coffee

**An interactive specialty coffee storefront built with HTML, CSS, JavaScript, and Canvas 2D.**

![Version](https://img.shields.io/badge/Version-1.0.0-B7834B?style=flat-square)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-8B5E3C?style=flat-square)
![Dependencies](https://img.shields.io/badge/Dependencies-None-555555?style=flat-square)

NOVA Coffee explores the intersection of digital commerce, visual storytelling, and motion design. The project combines a warm, espresso-inspired visual identity with a responsive storefront, a scroll-driven cinematic experience, and a real-time coffee customization interface.

The current release (v1.0.0) is a standalone front-end concept designed to be extended into a full-stack coffee ordering platform.

## Live Demo

<p align="center">
  <a href="https://maxi7x.github.io/nova-coffee/">
    <img src="https://img.shields.io/badge/NOVA%20COFFEE-LAUNCH%20LIVE%20DEMO%20%E2%86%97-B7834B?style=for-the-badge&amp;labelColor=352115&amp;logo=buymeacoffee&amp;logoColor=F7ECDF" alt="Launch NOVA Coffee live demo">
  </a>
</p>

<p align="center"><em>Explore the motion. Discover the craft. Build your own coffee.</em></p>

## Project Preview

![NOVA Coffee storefront preview](assets/preview.png)

## Features

- **Immersive hero:** animated Canvas coffee artwork, orbiting coffee beans, steam, and pointer-responsive motion.
- **Cinematic storytelling:** a scroll-driven experience across three chapters — Origin, Heat, and Ritual.
- **Dynamic coffee menu:** product cards, category filtering, and interactive hover effects.
- **Coffee Lab:** drink customization with size and extra options, a live visual preview, and automatic price calculations.
- **Shopping bag:** quantity management, item removal, subtotal calculations, and browser-based persistence using `localStorage`.
- **Responsive interface:** layouts for desktop, tablet, and mobile, with a custom desktop cursor and mobile navigation.
- **Accessibility and motion controls:** a motion toggle, reduced-motion support, keyboard navigation, and semantic markup.
- **Performance and discoverability:** responsive images, lazy loading, asynchronous image decoding, high-DPI Canvas rendering, a custom SVG favicon, and search and social metadata.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| HTML5 | Semantic page structure and forms |
| CSS3 | Design tokens, responsive layouts, transitions, and animations |
| Vanilla JavaScript | Application state, catalog filtering, customization, and shopping bag logic |
| Canvas 2D API | Procedural illustrations, particles, and motion graphics |
| Web Storage API | Local shopping bag persistence |

No JavaScript frameworks, package installation, or build process are required for the current release.

## Project Structure

```text
nova-coffee/
├── index.html     # Page structure, sections, and metadata
├── style.css      # Visual identity, layouts, and animations
├── script.js      # Rendering engine, interactions, and application logic
├── favicon.svg    # NOVA brand icon
├── README.md      # Project documentation
├── LICENSE        # MIT license for the source code
└── assets/
    └── preview.png # Storefront screenshot
```

The source is organized into numbered sections with descriptive comments. The JavaScript separates drawing routines, animation timing, product rendering, customization logic, storage, and interface events. Product prices are represented internally as integer cents.

## Getting Started

1. Clone or download the repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` with the Live Server extension.

Alternatively, serve the project with Python from its root directory:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser. An internet connection is required for remote photography and Google Fonts; the Canvas illustrations and favicon are included in the source.

## Backend Integration Roadmap

The current front end provides a foundation for a full-stack application. The product catalog, customization controls, and shopping bag can be connected to a server-side API while preserving the existing visual experience.

### Proposed Architecture

```text
Browser (HTML / CSS / JavaScript / Canvas)
                |
          REST API / JSON
                |
        Node.js + Express
                |
          SQLite database
```

SQLite is proposed for the initial prototype, with PostgreSQL as an option for a larger deployment.

### Planned Features

- [ ] Database-backed product catalog, prices, sizes, and extras.
- [ ] Order creation, server-side price calculation, and order status tracking.
- [ ] Persistent contact messages and optional email notifications.
- [ ] Protected administration dashboard for products, orders, and messages.
- [ ] Optional customer accounts, order history, and payment integration.

### Proposed API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/products` | Retrieve the coffee menu |
| POST | `/api/orders` | Validate and create an order |
| GET | `/api/orders/:id` | Retrieve order status with access controls |
| POST | `/api/contact` | Validate and store a contact message |
| POST | `/api/admin/login` | Authenticate an administrator |
| PATCH | `/api/admin/products/:id` | Update a product (admin only) |
| PATCH | `/api/admin/orders/:id` | Update order status (admin only) |

The server would validate product IDs, sizes, extras, and quantities against the catalog and calculate the authoritative total. Authentication, authorization, input validation, rate limiting, and secure configuration would be required before public use.

**All backend features and endpoints are planned extensions, not implemented services in the current release.**

## Current Scope

NOVA Coffee is a fictional brand and a front-end portfolio concept. Product data and prices are illustrative. The checkout and contact form are demonstrations only; no orders, payments, or messages are transmitted. Canvas 2D uses perspective projection to simulate depth rather than a WebGL 3D model.

## Credits

- Photography: [Unsplash](https://unsplash.com/) — [image license](https://unsplash.com/license).
- Typography: DM Sans and Space Grotesk via [Google Fonts](https://fonts.google.com/).

## License

The project source code is licensed under the [MIT License](LICENSE). Third-party photography and fonts remain subject to their respective licenses.

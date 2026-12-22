---
name: "Clínicas Finanzas — Sistema de Diseño Empresarial"
description: "Sistema de diseño SaaS financiero de alta densidad, claridad operativa y colaboración en tiempo real para la gestión de cuatro centros de salud en Chile."
---

## Overview

**Clínicas Finanzas** es una plataforma empresarial de gestión y control de gastos diarios diseñada para equipos administrativos, directivos y encargados de marketing de cuatro centros de salud en Chile (*Salud Mental Para Todos*, *Más Vida y Salud*, *Centro Mentalidad Saludable* y *Prosalud*).

La estética sigue un enfoque **Corporativo Moderno y Minimalista de Alta Densidad**, inspirado en herramientas SaaS financieras y hojas de cálculo colaborativas profesionales. Prioriza la lectura prolongada sin fatiga visual, la jerarquía numérica precisa, la separación sutil mediante bordes finos y contraste tonal, y una navegación persistente en azul petróleo oscuro que ancla un área de trabajo clara y luminosa.

**Reglas estrictas de diseño:**
- **Prohibido:** gradientes excesivos, glassmorphism (`backdrop-blur`), colores neón o sobresaturados, ilustraciones decorativas, emojis, contenedores anidados en exceso y apariencia de landing page.
- **Obligatorio:** tarjetas blancas (`surface-container-lowest`) sobre fondo claro (`surface`), bordes discretos (`outline-variant`), sombras ambientales mínimas, tipografía tabular (`tabular-nums`) para toda cifra monetaria y uso exclusivo de **Material Symbols Outlined** para iconografía.

## Colors

La paleta combina un **azul petróleo oscuro** para la barra lateral de navegación, un **azul corporativo** para acciones primarias y foco interactivo, y **grises neutros fríos** sobre blanco para maximizar la legibilidad de tablas densas. Los colores semánticos se reservan estrictamente para estados financieros, conciliación y alertas presupuestarias.

- **Sidebar (Azul Petróleo Oscuro):** `#0F2933` con texto `#F8FAFC` y estado activo `#163A47` / borde `#38BDF8` discreto.
- **Primary (Azul Corporativo):** `#00467D` para botones primarios, enlaces activos y foco de celda en planilla.
- **Surface (Área de Trabajo Clara):** `#F8F9FF` como lienzo general y `#FFFFFF` para tarjetas, tablas y barra superior.
- **Identificadores de Clínica:** Tonos discretos y contrastados para distinguir visualmente cada centro sin saturar la tabla.

```yaml
colors:
  primary: "#00467D"
  on-primary: "#FFFFFF"
  primary-container: "#1B5E9E"
  on-primary-container: "#FFFFFF"
  primary-tint: "#EAF1FF"
  on-primary-tint: "#00315B"
  secondary: "#49626D"
  on-secondary: "#FFFFFF"
  secondary-container: "#CCE7F4"
  on-secondary-container: "#1B343E"
  tertiary: "#004B5E"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#00647D"
  on-tertiary-container: "#FFFFFF"
  sidebar: "#0F2933"
  on-sidebar: "#F1F5F9"
  sidebar-muted: "#94A3B8"
  sidebar-hover: "#163A47"
  sidebar-active: "#1B495B"
  sidebar-border: "#1E4250"
  background: "#F6F8FB"
  on-background: "#0B1C30"
  surface: "#F6F8FB"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E8EEF5"
  surface-container-high: "#DCE5F0"
  on-surface: "#0B1C30"
  on-surface-variant: "#475569"
  outline: "#64748B"
  outline-variant: "#E2E8F0"
  error: "#BF0715"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#991B1B"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  clinic-smpt: "#1D4ED8"
  clinic-smpt-bg: "#DBEAFE"
  clinic-mvys: "#0F766E"
  clinic-cms: "#6D28D9"
  clinic-prosalud: "#B45309"
  clinic-mvys-bg: "#CCFBF1"
  clinic-cms-bg: "#EDE9FE"
  clinic-prosalud-bg: "#FEF3C7"
  collab-user-a: "#2563EB"
  collab-user-b: "#047857"
  collab-user-c: "#B45309"
```

## Typography

El sistema utiliza exclusivamente tres familias tipográficas de Google Fonts con roles estrictamente separados:
1. **Afacad Flux:** Títulos principales, títulos de secciones, títulos de tarjetas, encabezados de modales y nombre de la aplicación.
2. **Instrument Sans:** Textos generales, elementos de interfaz, navegación, botones, formularios, encabezados de tablas, descripciones y notificaciones.
3. **Source Code Pro:** Valores monetarios, valores numéricos, porcentajes, fechas, horas, totales, subtotales e indicadores financieros (siempre con `tabular-nums`).

Para iconografía se utiliza exclusivamente **Material Symbols Outlined**.

```yaml
typography:
  headline-lg:
    fontFamily: "Afacad Flux"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Afacad Flux"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Afacad Flux"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Afacad Flux"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Afacad Flux"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-xl:
    fontFamily: "Source Code Pro"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

La aplicación utiliza un **App Shell fijo de escritorio** optimizado para resoluciones de `1920x1080` y `1366x768`, con una barra lateral fija a la izquierda (`230px` expandida, `64px` contraída) y una barra superior de `52px` de altura. El área principal de contenido utiliza una grilla fluida de 12 columnas con una escala base estricta de `4px` / `8px` para maximizar el aprovechamiento del espacio sin saturación.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 20px
  sidebar-width: 230px
  sidebar-collapsed: 64px
  topbar-height: 52px
```

## Elevation & Depth

La jerarquía visual se construye mediante **superficies planas, contraste tonal y bordes finos de 1px** (`outline-variant: #E2E8F0`), evitando sombras pesadas o elevaciones dramáticas.
- **Nivel 0 (Lienzo):** Fondo `surface` (`#F6F8FB`).
- **Nivel 1 (Tarjetas y Tablas):** Fondo `surface-container-lowest` (`#FFFFFF`) con borde `1px solid #E2E8F0` y sombra muy sutil (`0 1px 2px rgba(11, 28, 48, 0.04)`).
- **Nivel 2 (Popovers, Tooltips y Modales):** Fondo `#FFFFFF`, borde `#CBD5E1` y sombra ambiental moderada (`0 10px 25px -5px rgba(11, 28, 48, 0.12)`).

## Shapes

Esquinas ligeramente redondeadas para transmitir precisión técnica y modernidad sin perder formalidad empresarial.

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones rápidas y funcionales. Los cambios de estado en botones, filas de tabla y celdas editables ocurren en `100ms` para ofrecer respuesta inmediata durante jornadas de trabajo prolongadas. Se respeta `prefers-reduced-motion` y no se animan propiedades de layout.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Idioma y tono:** Español de Chile formal, directo y operativo. Sin tecnicismos innecesarios ni frases promocionales.
- **Mayúsculas:** Tipo oración (*Sentence case*) en encabezados, botones, etiquetas y navegación. Siglas oficiales siempre en mayúsculas (`SMPT`, `MVyS`, `CMS`, `SNW`, `CRM`, `CLP`).
- **Formatos regionales obligatorios:**
  - Moneda: Pesos chilenos (`CLP`) con signo peso y separador de miles con punto, sin decimales (ej. `$1.250.000`).
  - Fechas: `DD/MM/AAAA` (ej. `18/12/2026`).
  - Horario: Formato 24 horas, zona horaria Santiago de Chile (ej. `14:35`).
- **Etiquetas de acción:** Verbos claros en infinitivo orientados al resultado (`Registrar gasto`, `Exportar reporte`, `Enviar reporte`, `Guardar cambios`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`

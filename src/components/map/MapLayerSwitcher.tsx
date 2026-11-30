'use client';

/**
 * Nascentes do Cariri — Seletor Acessível de Camada Base do Mapa (MapLayerSwitcher)
 * Permite alternar entre a visualização padrão (OpenStreetMap) e imagem de satélite
 * preservando acessibilidade por teclado, foco visível e isolamento de eventos do Leaflet.
 */

import type { SyntheticEvent } from 'react';
import {
  MAP_BASE_LAYER_OPTIONS,
  type MapBaseLayerId,
} from './map-layers';
import styles from './MapLayerSwitcher.module.css';

export interface MapLayerSwitcherProps {
  readonly activeLayer: MapBaseLayerId;
  readonly onChange: (nextLayer: MapBaseLayerId) => void;
  readonly className?: string | undefined;
}

/**
 * Impede que eventos de clique, toque, rolagem ou teclado no seletor
 * propaguem para o container interativo do Leaflet subjacente.
 */
function stopMapEventPropagation(event: SyntheticEvent): void {
  event.stopPropagation();
}

function LayerIcon({ id }: { readonly id: MapBaseLayerId }) {
  if (id === 'satellite') {
    return (
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8" />
        <path d="M3.6 15h16.8" />
        <path d="M11.5 3a15 15 0 0 0 0 18" />
        <path d="M12.5 3a15 15 0 0 1 0 18" />
      </svg>
    );
  }

  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </svg>
  );
}

export default function MapLayerSwitcher({
  activeLayer,
  onChange,
  className,
}: MapLayerSwitcherProps) {
  const containerClassName = className
    ? `${styles.switcher} ${className}`
    : styles.switcher;

  return (
    <div
      role="group"
      aria-label="Camada base do mapa"
      className={containerClassName}
      onClick={stopMapEventPropagation}
      onDoubleClick={stopMapEventPropagation}
      onMouseDown={stopMapEventPropagation}
      onPointerDown={stopMapEventPropagation}
      onTouchStart={stopMapEventPropagation}
      onWheel={stopMapEventPropagation}
      onKeyDown={stopMapEventPropagation}
      data-testid="map-layer-switcher"
    >
      {MAP_BASE_LAYER_OPTIONS.map((option) => {
        const isActive = activeLayer === option.id;
        const buttonClassName = isActive
          ? `${styles.optionButton} ${styles.optionButtonActive}`
          : styles.optionButton;

        return (
          <button
            key={option.id}
            type="button"
            className={buttonClassName}
            aria-pressed={isActive}
            title={option.title}
            onClick={() => {
              if (!isActive) {
                onChange(option.id);
              }
            }}
            data-testid={`map-layer-option-${option.id}`}
          >
            <span className={styles.optionIcon} aria-hidden="true">
              <LayerIcon id={option.id} />
            </span>
            <span className={styles.optionLabel}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

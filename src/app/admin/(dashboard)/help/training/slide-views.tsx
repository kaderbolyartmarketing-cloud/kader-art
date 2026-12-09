'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowRight, Check, ImageIcon, Info, Lightbulb } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type {
  CalloutSlide,
  FlowSlide,
  RecapSlide,
  ShotSlide,
  Slide,
  StepsSlide,
  TitleSlide,
} from '@/lib/training/types'

export interface NextDeckLink {
  id: string
  title: string
}

const CALLOUT_ICONS: Record<CalloutSlide['tone'], LucideIcon> = {
  tip: Lightbulb,
  warning: AlertTriangle,
  info: Info,
}

const CALLOUT_LABELS: Record<CalloutSlide['tone'], string> = {
  tip: 'Tip',
  warning: 'Be careful',
  info: 'Good to know',
}

function TitleView({ slide, deckTitle }: { slide: TitleSlide; deckTitle: string }) {
  return (
    <div className="admin-training-slide admin-training-slide--title">
      <p className="admin-training-eyebrow">{deckTitle}</p>
      <h2 className="admin-training-title-heading">{slide.title}</h2>
      <p className="admin-training-title-sub">{slide.subtitle}</p>
    </div>
  )
}

function StepsView({ slide }: { slide: StepsSlide }) {
  return (
    <div className="admin-training-slide">
      <h2 className="admin-training-heading">{slide.title}</h2>
      {slide.intro && <p className="admin-training-intro">{slide.intro}</p>}
      <ol className="admin-training-steps">
        {slide.steps.map((step, index) => (
          <li key={step.title} className="admin-training-step">
            <span className="admin-training-step-number" aria-hidden>
              {index + 1}
            </span>
            <div>
              <strong>{step.title}</strong>
              {step.body && <p>{step.body}</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function FlowView({ slide }: { slide: FlowSlide }) {
  return (
    <div className="admin-training-slide">
      <h2 className="admin-training-heading">{slide.title}</h2>
      {slide.intro && <p className="admin-training-intro">{slide.intro}</p>}
      <ol className="admin-training-flow">
        {slide.nodes.map((node) => (
          <li key={node.label} className="admin-training-flow-node">
            <strong>{node.label}</strong>
            {node.detail && <span>{node.detail}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function CalloutView({ slide }: { slide: CalloutSlide }) {
  const Icon = CALLOUT_ICONS[slide.tone]
  return (
    <div className="admin-training-slide">
      <h2 className="admin-training-heading">{slide.title}</h2>
      <div className={`admin-training-callout is-${slide.tone}`}>
        <div className="admin-training-callout-head">
          <Icon aria-hidden />
          <span>{CALLOUT_LABELS[slide.tone]}</span>
        </div>
        <p className="admin-training-callout-body">{slide.body}</p>
        {slide.points && (
          <ul className="admin-training-points">
            {slide.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function ShotView({ slide }: { slide: ShotSlide }) {
  const [failed, setFailed] = useState(false)
  const showImage = !slide.image.pending && !failed

  return (
    <div className="admin-training-slide">
      <h2 className="admin-training-heading">{slide.title}</h2>
      <p className="admin-training-intro">{slide.caption}</p>
      <figure className="admin-training-shot">
        <div className="admin-training-shot-frame">
          {showImage ? (
            // Plain img: screenshots are static files captured at a 16:10 ratio.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slide.image.src}
              alt={slide.image.alt}
              onError={() => setFailed(true)}
              draggable={false}
            />
          ) : (
            <div className="admin-training-shot-placeholder" role="img" aria-label={slide.image.alt}>
              <ImageIcon aria-hidden />
              <span>Screenshot coming soon</span>
            </div>
          )}
          {slide.highlights.map((box) => (
            <span
              key={`${box.x}-${box.y}-${box.label ?? ''}`}
              className="admin-training-highlight"
              style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}
            >
              {box.label && <span className="admin-training-highlight-label">{box.label}</span>}
            </span>
          ))}
        </div>
      </figure>
    </div>
  )
}

function RecapView({ slide, next }: { slide: RecapSlide; next: NextDeckLink | null }) {
  return (
    <div className="admin-training-slide">
      <h2 className="admin-training-heading">{slide.title}</h2>
      <ul className="admin-training-recap">
        {slide.points.map((point) => (
          <li key={point}>
            <Check aria-hidden />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      {next && (
        <Link href={`/admin/help/training/${next.id}`} className="admin-training-next-deck">
          <span>
            <small>Up next</small>
            <strong>{next.title}</strong>
          </span>
          <ArrowRight aria-hidden />
        </Link>
      )}
    </div>
  )
}

export function SlideView({
  slide,
  deckTitle,
  nextDeck,
}: {
  slide: Slide
  deckTitle: string
  nextDeck: NextDeckLink | null
}) {
  switch (slide.layout) {
    case 'title':
      return <TitleView slide={slide} deckTitle={deckTitle} />
    case 'steps':
      return <StepsView slide={slide} />
    case 'flow':
      return <FlowView slide={slide} />
    case 'callout':
      return <CalloutView slide={slide} />
    case 'shot':
      return <ShotView slide={slide} />
    case 'recap':
      return <RecapView slide={slide} next={nextDeck} />
  }
}

/** Plain-text rendition of one slide, used by the outline view. */
export function SlideOutline({ slide }: { slide: Slide }) {
  switch (slide.layout) {
    case 'title':
      return <p>{slide.subtitle}</p>
    case 'steps':
      return (
        <>
          {slide.intro && <p>{slide.intro}</p>}
          <ol>
            {slide.steps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                {step.body ? `. ${step.body}` : ''}
              </li>
            ))}
          </ol>
        </>
      )
    case 'flow':
      return (
        <>
          {slide.intro && <p>{slide.intro}</p>}
          <ol>
            {slide.nodes.map((node) => (
              <li key={node.label}>
                <strong>{node.label}</strong>
                {node.detail ? `. ${node.detail}` : ''}
              </li>
            ))}
          </ol>
        </>
      )
    case 'callout':
      return (
        <>
          <p>{slide.body}</p>
          {slide.points && (
            <ul>
              {slide.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </>
      )
    case 'shot':
      return <p>{slide.caption}</p>
    case 'recap':
      return (
        <ul>
          {slide.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )
  }
}

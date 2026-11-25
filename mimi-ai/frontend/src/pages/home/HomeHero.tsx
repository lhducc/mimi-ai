import { useRef } from 'react'
import { Mascot } from '@/shared/ui/Brand'
import mic from '@/shared/assets/decorations/orbit/mic.webp'
import ticket from '@/shared/assets/decorations/orbit/ticket.webp'
import popcorn from '@/shared/assets/decorations/orbit/popcorn.webp'
import coffee from '@/shared/assets/decorations/orbit/coffee.webp'
import food from '@/shared/assets/decorations/orbit/food.webp'
import { useHeroOrbit } from './useHeroOrbit'
import styles from './HomeHero.module.css'

export function HomeHero({ name }: { name: string }) {
  const greetingName = name.trim().split(/\s+/).at(-1) || 'bạn'
  const scene = useRef<HTMLDivElement>(null)
  useHeroOrbit(scene)
  return (
    <section className={`home-hero ${styles.hero}`} aria-labelledby="home-title">
      <div className={styles.copy}>
        <span className="eyebrow">
          <span /> TRỢ LÝ AI CỦA BẠN
        </span>
        <h1 id="home-title">
          Chào <strong>{greetingName}</strong>!
        </h1>
        <p>
          Hôm nay <strong>MiMi</strong> có thể{' '}
          <span className={styles.ending}>giúp gì cho bạn?</span>
        </p>
      </div>
      <div ref={scene} className={styles.scene} aria-hidden="true" data-orbit-ready="false">
        <span className={styles.orbit} data-orbit-track />
        <span className={styles.aura} />
        <Mascot pose="companion" className={styles.mascot} />
        {[mic, ticket, popcorn, coffee, food].map((src) => (
          <span key={src} data-orbit-item className={styles.satellite}>
            <img src={src} alt="" width={256} height={256} decoding="async" />
          </span>
        ))}
        <span className={`${styles.spark} ${styles.far}`}>✦</span>
        <span className={`${styles.spark} ${styles.near}`}>✧</span>
      </div>
    </section>
  )
}

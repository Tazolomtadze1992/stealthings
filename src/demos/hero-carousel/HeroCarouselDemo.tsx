import { genres } from '../../shared/covers'
import { HeroCarousel } from './HeroCarousel'

// 11 covers, picked across genres so neighbours rarely look alike.
const books = Array.from({ length: 11 }, (_, i) => genres[i % genres.length].books[(i * 3) % 7])

export function HeroCarouselDemo() {
  return (
    <div className="flex w-full items-center justify-center">
      <HeroCarousel books={books} />
    </div>
  )
}

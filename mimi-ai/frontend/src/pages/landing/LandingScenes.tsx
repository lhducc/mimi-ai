import { useState } from 'react'
import { Brand, Mascot, Wave } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { RecipeIllustration } from '@/shared/ui/RecipeIllustration'
import latte from '@/shared/assets/food/bac-xiu.png'
import styles from './LandingPage.module.css'
import { LandingFeatureLink } from './LandingFeatureLink'

export function ConversationScene() {
  const [time, setTime] = useState('19:15')
  return (
    <div className={styles.conversationScene} aria-label="Thử chọn giờ cùng MiMi">
      <div className={styles.sceneBar}>
        <Brand />
        <span>
          <i /> Cùng MiMi
        </span>
      </div>
      <div className={styles.userBubble}>Tối nay đi xem phim nha, MiMi!</div>
      <div className={styles.assistantReply}>
        <span className={styles.miniMascot}>
          <Mascot pose="callSuggesting" />
        </span>
        <div>
          <strong>Mình cùng chọn giờ nhé.</strong>
          <span>Bạn thích khung giờ nào?</span>
        </div>
      </div>
      <fieldset className={styles.timeChoices}>
        <legend>Chọn thử một khung giờ</legend>
        {['18:00', '19:15', '20:30'].map((slot) => (
          <button key={slot} aria-pressed={time === slot} onClick={() => setTime(slot)}>
            <Icon name="clock" size={18} />
            <strong>{slot}</strong>
            <span>2D · Phụ đề</span>
            {time === slot && <Icon name="check" size={17} />}
          </button>
        ))}
      </fieldset>
      <div className={styles.selectionReply} role="status" aria-live="polite" key={time}>
        <Icon name="check" size={18} />
        <span>
          Đã chọn <strong>{time}</strong>. Mình tiếp tục nhé!
        </span>
      </div>
      <div className={styles.sceneInput} aria-hidden="true">
        <Icon name="mic" size={19} />
        <span>Nói hoặc chạm, tùy bạn.</span>
        <Wave />
      </div>
    </div>
  )
}

const everydayStories = {
  cinema: {
    label: 'Vé xem phim', icon: 'film',
    title: 'Hẹn nhau ở rạp nhé.', partner: 'Cinestar · CGV · Lotte',
    request: 'Tối nay mình muốn đi xem phim.',
    reply: 'Mình cùng chọn giờ nhé!',
    question: 'Bạn thích khung giờ nào?', options: ['18:00', '19:15', '20:30'],
    action: 'Chọn phim', destination: 'cinema',
    art: '/showcase/everyday-cinema.webp',
    alt: 'Hai ghế rạp phim tím hồng và cặp vé óng ánh',
  },
  bus: {
    label: 'Vé xe khách', icon: 'bus',
    title: 'Đi một nơi bạn thích.', partner: 'FUTA Bus Lines',
    request: 'Cuối tuần mình muốn đi Đà Lạt.',
    reply: 'Mình tìm chuyến theo giờ bạn muốn.',
    question: 'Bạn muốn đi lúc nào?', options: ['Buổi sáng', 'Buổi chiều', 'Buổi tối'],
    action: 'Tìm chuyến xe', destination: 'bus',
    art: '/showcase/everyday-bus.webp',
    alt: 'Minh họa xe khách cam trên đường cong lavender',
  },
  coffee: {
    label: 'Đồ uống', icon: 'coffee',
    title: 'Một ly ngon, đúng ý.', partner: 'Highlands Coffee',
    request: 'Một ly cà phê sữa, ít đá nhé.',
    reply: 'Bạn chỉnh lượng đá theo ý mình nhé!',
    question: 'Bạn thích lượng đá thế nào?', options: ['Bình thường', 'Ít đá'],
    action: 'Chọn đồ uống', destination: 'food',
    art: '/showcase/everyday-coffee.webp',
    alt: 'Ly cà phê sữa đá cùng phin cà phê tím trên khay hồng',
  },
} as const

export function EverydayScene() {
  const [selected, setSelected] = useState<keyof typeof everydayStories>('cinema')
  const [choices, setChoices] = useState({ cinema: '19:15', bus: 'Buổi sáng', coffee: 'Ít đá' })
  const story = everydayStories[selected]
  return (
    <div className={styles.dayShowcase}>
      <div className={styles.dayServices} role="group" aria-label="Khám phá dịch vụ cùng MiMi">
        {(Object.keys(everydayStories) as Array<keyof typeof everydayStories>).map(key => (
          <button key={key} aria-pressed={selected === key} aria-controls="everyday-preview" onClick={() => setSelected(key)}>
            <Icon name={everydayStories[key].icon} size={20} />
            {everydayStories[key].label}
            {selected === key && <Icon name="check" size={17} />}
          </button>
        ))}
      </div>
      <div className={styles.dayScene} id="everyday-preview" key={selected}>
        <div className={styles.dayVisual}>
          <div className={styles.dayArtwork} data-loop><img src={story.art} alt={story.alt} width={768} height={768} /></div>
          <h3>{story.title}</h3>
          <span>{story.partner}</span>
        </div>
        <div className={styles.dayStory}>
          <div className={styles.dayRequest}><Icon name="mic" size={20} /><span>“{story.request}”</span></div>
          <div className={styles.dayReply}><span className={styles.dayVoiceMark} aria-hidden="true"><Wave /></span><strong>{story.reply}</strong></div>
          <fieldset className={styles.dayChoices}>
            <legend>{story.question}</legend>
            {story.options.map(option => (
              <button key={option} aria-pressed={choices[selected] === option} onClick={() => setChoices(previous => ({ ...previous, [selected]: option }))}>
                {choices[selected] === option && <Icon name="check" size={16} />}{option}
              </button>
            ))}
          </fieldset>
          <div className={styles.dayNext}>
            <span aria-live="polite"><Icon name="check" size={16} />Đã chọn {choices[selected].toLocaleLowerCase('vi-VN')}</span>
            <LandingFeatureLink destination={story.destination}>{story.action}<Icon name="arrowRight" size={18} /></LandingFeatureLink>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AccessibilityScene() {
  const [input, setInput] = useState<'voice' | 'touch'>('voice')
  const [ice, setIce] = useState('Ít đá')
  return (
    <div className={styles.accessScene}>
      <div className={styles.accessTabs} role="group" aria-label="Cách tương tác với MiMi">
        <button aria-pressed={input === 'voice'} onClick={() => setInput('voice')}>
          <Icon name="mic" size={20} /> Giọng nói
        </button>
        <button aria-pressed={input === 'touch'} onClick={() => setInput('touch')}>
          <Icon name="grid" size={20} /> Chạm chọn
        </button>
      </div>
      <div className={styles.accessIllustration} key={input}>
        <div className={styles.accessUtterance}>
          <Icon name={input === 'voice' ? 'mic' : 'coffee'} size={20} />
          <span>{input === 'voice' ? '“MiMi ơi, một ly bạc xỉu ít đá.”' : 'Một ly bạc xỉu, theo ý bạn.'}</span>
          {input === 'voice' && <Wave />}
        </div>
        <div className={styles.accessDrink}>
          <div className={styles.accessDrinkArt}>
            <span aria-hidden="true" />
            <img src={latte} alt="Ly bạc xỉu trong minh họa chọn đồ uống cùng MiMi" />
          </div>
          <div className={styles.accessRecipe}>
            <span>Đồ uống của bạn</span>
            <h3>Bạc xỉu đá</h3>
            <span>Size M</span>
            {input === 'voice' ? (
              <div className={styles.accessPreference}><RecipeIllustration kind="ice" light className={styles.accessIceArt} /><Icon name="check" size={18} /> Ít đá</div>
            ) : (
              <div className={styles.accessIceChoices} role="group" aria-label="Chọn thử lượng đá">
                {['Bình thường', 'Ít đá'].map(option => (
                  <button key={option} aria-pressed={ice === option} onClick={() => setIce(option)}>
                    <RecipeIllustration kind="ice" light={option === 'Ít đá'} className={styles.accessIceArt} />{ice === option && <Icon name="check" size={15} />}{option}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className={styles.accessMimiReply} aria-live="polite">
          <Mascot pose="callSuggesting" />
          <div>
            <strong>{input === 'voice' ? 'Ít đá, đúng ý bạn.' : `${ice}, mình nhớ rồi.`}</strong>
            <span>Bạn xem lại trước khi đặt nhé.</span>
          </div>
        </div>
      </div>
      <div className={styles.readerSupport}>
        <Icon name="headphones" size={19} />
        <span>Có chế độ trợ năng khi bạn cần.</span>
      </div>
    </div>
  )
}

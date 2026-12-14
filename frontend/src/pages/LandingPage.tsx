import '../landing.css';
import { CtaLink } from '../components/landing/CtaLink';
import { HeroDemo } from '../components/landing/HeroDemo';
import {
  ArrowDownIcon,
  CheckIcon,
  PlusIcon,
} from '../components/Icons';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  FAQ_ITEMS,
  LANDING_JSON_LD,
  LANDING_META,
} from './landingContent';

const NAV_LINKS = [
  { href: '#features', label: 'Возможности' },
  { href: '#how', label: 'Как это работает' },
  { href: '#faq', label: 'Вопросы' },
];

const RIBBON_WORDS = ['Записать', 'Отметить', 'Вычеркнуть', 'Выдохнуть'];

const PAINS = [
  'Дела крутятся в голове и мешают выдохнуть даже вечером.',
  'Списки теряются среди заметок, вкладок и скриншотов.',
  'В планировщике больше настроек, чем самих дел.',
];

const GAINS = [
  'Всё важное — на одном экране, без лишних разделов.',
  'Одна задача — одно понятное действие.',
  'Прогресс виден с первого взгляда.',
];

const BENEFITS = [
  {
    title: 'Ничего не забывается',
    text: 'Записали дело — голова свободна. Новые задачи появляются сверху, поэтому важное не тонет в конце списка.',
  },
  {
    title: 'Сделано — один клик',
    text: 'Отмечайте выполненное квадратом слева: задача зачёркивается, а прогресс-бар сразу показывает, сколько осталось.',
  },
  {
    title: 'Лишнее уходит сразу',
    text: 'Корзина справа удаляет задачу без подтверждений и лишних меню. В списке остаётся только то, что важно.',
  },
  {
    title: 'Задачи не пропадают',
    text: 'Обновили страницу, закрыли браузер или перезапустили сервер — список на месте. Задачи хранятся на сервере и привязаны к вашему аккаунту.',
  },
];

const INSIDE_ITEMS = [
  'Личный аккаунт: логин, пароль и повтор пароля',
  'Добавить задачу кнопкой или клавишей Enter',
  'Отметить выполненное одним кликом',
  'Удалить лишнее сразу, без лишних меню',
  'Фильтры «Все», «В работе», «Готово» и прогресс',
  'Сохранение после обновления страницы',
];

const ABSENT_ITEMS = [
  'Подтверждение почты, телефона и капча',
  'Подписка, пробный период и привязка карты',
  'Дедлайны, приоритеты, теги и 40 настроек',
  'Реклама и бесконечные уведомления',
  'Сложный онбординг и пустые экраны',
  'Корзина: удаление сразу и навсегда',
];

const FACTS = [
  { value: '4', label: 'базовых сценария работают уже сейчас' },
  { value: '0', label: 'подтверждений почты, карт и установок' },
  { value: '1', label: 'экран — и ничего не нужно искать' },
  { value: 'F5', label: 'обновили страницу — задачи на месте' },
];

function RibbonGroup() {
  return (
    <span className="lp-ribbon-group">
      {RIBBON_WORDS.map((word, index) => (
        <span className="lp-ribbon-item" key={`${word}-${index}`}>
          <span>{word}</span>
          <svg
            className="lp-ribbon-star"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 1c.4 4.2 2.8 6.6 7 7-4.2.4-6.6 2.8-7 7-.4-4.2-2.8-6.6-7-7 4.2-.4 6.6-2.8 7-7Z"
              fill="currentColor"
            />
          </svg>
        </span>
      ))}
    </span>
  );
}

function LandingPage() {
  usePageMeta({
    title: LANDING_META.title,
    description: LANDING_META.description,
    robots: LANDING_META.robots,
    jsonLd: LANDING_JSON_LD,
  });

  const year = new Date().getFullYear();

  return (
    <div className="lp" id="top">
      <a className="lp-skip" href="#main">
        Перейти к содержанию
      </a>

      <div className="lp-bg" aria-hidden="true">
        <span className="lp-blob lp-blob--green" />
        <span className="lp-blob lp-blob--peach" />
        <span className="lp-blob lp-blob--peach-low" />
      </div>

      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <a href="/" className="lp-brand" aria-label="Список задач — на главную">
            <span className="lp-brand-mark" aria-hidden="true">
              <CheckIcon />
            </span>
            <span className="lp-brand-name">Список задач</span>
          </a>

          <nav className="lp-nav" aria-label="Основная навигация">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="lp-nav-link">
                {link.label}
              </a>
            ))}
          </nav>

          <CtaLink location="header" size="small" />
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="lp-hero" aria-labelledby="lp-hero-title">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-eyebrow">
                <span className="lp-eyebrow-line" aria-hidden="true" />
                Список задач · без лишнего
              </p>
              <h1 id="lp-hero-title" className="lp-hero-title">
                Меньше <span className="lp-nowrap">в голове.</span>
                <br />
                <em>
                  Больше <span className="lp-nowrap">сделано.</span>
                  <svg
                    className="lp-scribble"
                    viewBox="0 0 260 14"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 9.5C46 3 88 3.5 126 7.5c38 3.8 82 2.6 130-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </em>
              </h1>
              <p className="lp-lead">
                Записывайте дела, отмечайте сделанное и вычёркивайте лишнее.
                Простой личный планировщик, который освобождает голову — без
                почты, подтверждений и сложных настроек.
              </p>

              <div className="lp-hero-actions">
                <CtaLink location="hero" />
                <a className="lp-secondary" href="#how">
                  Как это работает
                  <ArrowDownIcon />
                </a>
              </div>

              <ul className="lp-assurances" aria-label="Условия использования">
                <li>
                  <CheckIcon />
                  Бесплатно
                </li>
                <li>
                  <CheckIcon />
                  Без почты и подтверждений
                </li>
                <li>
                  <CheckIcon />
                  Без карты
                </li>
              </ul>
              <p className="lp-hero-note">
                Логин, пароль — и первая задача за 10 секунд. Устанавливать
                ничего не нужно.
              </p>
            </div>

            <HeroDemo />
          </div>
        </section>

        <div className="lp-ribbon" aria-hidden="true">
          <div className="lp-ribbon-track">
            <RibbonGroup />
            <RibbonGroup />
            <RibbonGroup />
            <RibbonGroup />
          </div>
        </div>

        <section
          className="lp-section"
          id="problem"
          aria-labelledby="lp-problem-title"
        >
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">Проблема → решение</p>
              <h2 id="lp-problem-title" className="lp-h2">
                В голове тесно, когда дел <em>больше пяти.</em>
              </h2>
              <p className="lp-section-lead">
                Заметки тонут в чужих вкладках, а планировщики обрастают тегами,
                приоритетами и настройками ещё до первой задачи. Мы оставили
                только то, что помогает закрывать дела.
              </p>
            </div>

            <div className="lp-compare">
              <article className="lp-compare-card lp-compare-card--pain">
                <p className="lp-compare-label">Когда всё в голове</p>
                <h3>«Помню, что что-то забыл»</h3>
                <ul>
                  {PAINS.map((pain) => (
                    <li key={pain}>
                      <span className="lp-mark lp-mark--cross" aria-hidden="true">
                        <PlusIcon />
                      </span>
                      {pain}
                    </li>
                  ))}
                </ul>
              </article>

              <article className="lp-compare-card lp-compare-card--gain">
                <p className="lp-compare-label">Когда всё в списке</p>
                <h3>«Записал. Сделал. Вычеркнул»</h3>
                <ul>
                  {GAINS.map((gain) => (
                    <li key={gain}>
                      <span className="lp-mark lp-mark--check" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      {gain}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section
          className="lp-section lp-features"
          id="features"
          aria-labelledby="lp-features-title"
        >
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">Что вы получаете</p>
              <h2 id="lp-features-title" className="lp-h2">
                Меньше напряжения.
                <br />
                <em>Больше сделанного.</em>
              </h2>
              <p className="lp-section-lead">
                Никаких десятков функций «на всякий случай». Четыре вещи, которые
                действительно нужны каждый день.
              </p>
            </div>

            <div className="lp-benefits">
              {BENEFITS.map((benefit, index) => (
                <article className="lp-benefit" key={benefit.title}>
                  <span className="lp-benefit-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-how" id="how" aria-labelledby="lp-how-title">
          <div className="lp-container">
            <div className="lp-section-head lp-section-head--split">
              <div>
                <p className="lp-kicker">Как это работает</p>
                <h2 id="lp-how-title" className="lp-h2">
                  Три шага.
                  <br />
                  <em>Ноль инструкций.</em>
                </h2>
              </div>
              <p className="lp-section-lead">
                Освоитесь быстрее, чем заварится чай. А если что-то пойдёт не
                так — интерфейс подскажет, что делать.
              </p>
            </div>

            <ol className="lp-steps">
              <li className="lp-step">
                <span className="lp-step-num" aria-hidden="true">
                  01
                </span>
                <h3>Запишите</h3>
                <p>
                  Создайте аккаунт по логину и паролю, затем введите дело и
                  нажмите Enter. Название — до 200 символов.
                </p>
                <div className="lp-mock lp-mock-input" aria-hidden="true">
                  <span className="lp-mock-placeholder">
                    Позвонить в сервис
                  </span>
                  <span className="lp-mock-enter">Enter</span>
                </div>
              </li>

              <li className="lp-step">
                <span className="lp-step-num" aria-hidden="true">
                  02
                </span>
                <h3>Отметьте</h3>
                <p>
                  Сделанное — один клик по квадрату слева. Задача зачёркивается,
                  а вкладки и счётчики обновляются сами.
                </p>
                <div className="lp-mock lp-mock-check" aria-hidden="true">
                  <span className="lp-mock-box">
                    <CheckIcon />
                  </span>
                  <span className="lp-mock-done">Оплатить интернет</span>
                </div>
              </li>

              <li className="lp-step">
                <span className="lp-step-num" aria-hidden="true">
                  03
                </span>
                <h3>Выдохните</h3>
                <p>
                  Вкладка «Готово» покажет результат, а прогресс-бар — сколько
                  ещё осталось. Список сохранится сам.
                </p>
                <div className="lp-mock lp-mock-progress" aria-hidden="true">
                  <div className="lp-mock-progress-head">
                    <span>Выполнено 2 из 3</span>
                    <strong>67%</strong>
                  </div>
                  <div className="lp-mock-track">
                    <span style={{ width: '67%' }} />
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section
          className="lp-section"
          id="inside"
          aria-labelledby="lp-inside-title"
        >
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">Честно о продукте</p>
              <h2 id="lp-inside-title" className="lp-h2">
                Что внутри — и чего <em>сознательно нет.</em>
              </h2>
              <p className="lp-section-lead">
                Хороший инструмент определяется не длиной списка функций, а тем,
                от чего он избавляет.
              </p>
            </div>

            <div className="lp-inside-grid">
              <article className="lp-inside-card lp-inside-card--dark">
                <p className="lp-inside-label">Внутри</p>
                <h3>Всё, что нужно для порядка в делах</h3>
                <ul>
                  {INSIDE_ITEMS.map((item) => (
                    <li key={item}>
                      <span className="lp-inside-icon" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>

              <article className="lp-inside-card lp-inside-card--light">
                <p className="lp-inside-label">Сознательно нет</p>
                <h3>Всё, что только мешает начать</h3>
                <ul>
                  {ABSENT_ITEMS.map((item) => (
                    <li key={item}>
                      <span className="lp-inside-icon" aria-hidden="true">
                        <PlusIcon />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <dl className="lp-facts" aria-label="Коротко о продукте">
              {FACTS.map((fact) => (
                <div className="lp-fact" key={fact.label}>
                  <dt className="lp-fact-value">{fact.value}</dt>
                  <dd className="lp-fact-label">{fact.label}</dd>
                </div>
              ))}
            </dl>

            <p className="lp-mvp-note">
              <strong>Мы только в начале:</strong> в MVP нет подтверждения почты
              и восстановления пароля — сохраните пароль в надёжном месте. Зато
              всё из колонки «Внутри» уже работает.
            </p>
          </div>
        </section>

        <section className="lp-faq-band" id="faq" aria-labelledby="lp-faq-title">
          <div className="lp-container lp-faq-layout">
            <div className="lp-faq-intro">
              <p className="lp-kicker">Вопросы и ответы</p>
              <h2 id="lp-faq-title" className="lp-h2">
                Сомневаетесь?
                <br />
                <em>Это нормально.</em>
              </h2>
              <p className="lp-section-lead">
                Собрали то, о чём спрашивают чаще всего. Если ответа нет —
                просто попробуйте: это бесплатно и ни к чему не обязывает.
              </p>
            </div>

            <div className="lp-faq-list">
              {FAQ_ITEMS.map((item, index) => (
                <details
                  key={item.question}
                  className="lp-faq-item"
                  open={index === 0 || undefined}
                >
                  <summary className="lp-faq-summary">
                    <span className="lp-faq-num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="lp-faq-question">{item.question}</span>
                    <span className="lp-faq-icon" aria-hidden="true">
                      <PlusIcon />
                    </span>
                  </summary>
                  <p className="lp-faq-answer">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-final" aria-labelledby="lp-final-title">
          <div className="lp-container">
            <div className="lp-final-card">
              <div className="lp-final-decor" aria-hidden="true">
                <span className="lp-final-circle" />
                <span className="lp-final-dot" />
                <span className="lp-final-arc" />
              </div>

              <div className="lp-final-copy">
                <p className="lp-final-kicker">Ваш ход</p>
                <h2 id="lp-final-title" className="lp-final-title">
                  Освободите голову.
                  <br />
                  <em>Начните со списка.</em>
                </h2>
                <p className="lp-final-text">
                  Бесплатно и без подтверждения почты.
                  <br />
                  Один логин и пароль — и список ваш.
                </p>
              </div>

              <div className="lp-final-action">
                <CtaLink location="final" variant="light" />
                <p className="lp-final-note">
                  Никаких карт, подписок и подтверждений почты.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <a
              href="/"
              className="lp-brand lp-brand--footer"
              aria-label="Список задач — наверх"
            >
              <span className="lp-brand-mark" aria-hidden="true">
                <CheckIcon />
              </span>
              <span className="lp-brand-name">Список задач</span>
            </a>
            <p className="lp-footer-tagline">Спокойно. По списку.</p>
          </div>

          <nav className="lp-footer-nav" aria-label="Навигация в подвале">
            <a href="#features">Возможности</a>
            <a href="#how">Как это работает</a>
            <a href="#faq">Вопросы</a>
            <a href="/app">Открыть список</a>
          </nav>

          <p className="lp-footer-copy">
            © {year} «Список задач». Сделано для спокойных рабочих дней.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;

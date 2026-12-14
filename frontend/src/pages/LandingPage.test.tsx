import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import LandingPage from './LandingPage';
import { FAQ_ITEMS } from './landingContent';

function renderLanding() {
  return render(<LandingPage />);
}

describe('LandingPage', () => {
  it('показывает один H1, оффер и три главных CTA с одной целью', () => {
    renderLanding();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/Меньше в голове\.\s*Больше сделано\./);
    expect(headings[0]).toHaveAccessibleName(/Меньше в голове\.\s*Больше сделано\./);

    const ctaLinks = screen.getAllByRole('link', { name: 'Начать список' });
    expect(ctaLinks).toHaveLength(3);
    expect(ctaLinks.map((link) => link.getAttribute('data-cta-location'))).toEqual(
      ['header', 'hero', 'final'],
    );
    for (const link of ctaLinks) {
      expect(link).toHaveAttribute('href', '/app');
      expect(link).toHaveAttribute('data-cta', 'start-list');
    }

    expect(screen.getByText(/первая задача за 10 секунд/)).toBeInTheDocument();
    expect(
      screen.getByText(/Бесплатно и без подтверждения почты/),
    ).toBeInTheDocument();
  });

  it('ведёт по якорным ссылкам на существующие разделы страницы', () => {
    renderLanding();

    const anchorLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'),
    ).filter((link) => link.getAttribute('href') !== '#top');

    expect(anchorLinks.length).toBeGreaterThanOrEqual(6);
    for (const link of anchorLinks) {
      const href = link.getAttribute('href');
      expect(href).toBeTruthy();
      expect(document.querySelector(href as string)).not.toBeNull();
    }

    const ids = Array.from(document.querySelectorAll('[id]')).map(
      (element) => element.id,
    );
    expect(new Set(ids).size).toBe(ids.length);

    expect(
      screen.getByRole('heading', { name: /В голове тесно/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Меньше напряжения/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Три шага/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Что внутри/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Освободите голову/ }),
    ).toBeInTheDocument();
  });

  it('показывает все вопросы FAQ, первый из них раскрыт по умолчанию', () => {
    renderLanding();

    const items = Array.from(document.querySelectorAll('details.lp-faq-item'));
    expect(items).toHaveLength(FAQ_ITEMS.length);
    expect(FAQ_ITEMS.length).toBeGreaterThanOrEqual(8);

    FAQ_ITEMS.forEach((item, index) => {
      const summary = items[index]?.querySelector('summary');
      expect(summary).toHaveTextContent(item.question);
      expect(items[index]).toHaveTextContent(item.answer);
    });

    expect(items[0]).toHaveAttribute('open');
    expect(items[1]).not.toHaveAttribute('open');
    expect(document.querySelectorAll('details.lp-faq-item summary')).toHaveLength(
      FAQ_ITEMS.length,
    );
  });

  it('рассказывает о личном аккаунте, глазке для пароля и предупреждает о его потере', () => {
    renderLanding();

    const visibilityQuestion = FAQ_ITEMS.find(
      (item) => item.question === 'Кто видит мои задачи?',
    );
    expect(visibilityQuestion).toBeDefined();
    expect(screen.getByText(visibilityQuestion!.answer)).toHaveTextContent(
      'Только вы',
    );

    const passwordViewQuestion = FAQ_ITEMS.find((item) =>
      item.question.includes('посмотреть пароль'),
    );
    expect(passwordViewQuestion).toBeDefined();
    expect(screen.getByText(passwordViewQuestion!.answer)).toHaveTextContent(
      'глазка',
    );

    expect(
      screen.getByText(
        /в MVP нет подтверждения почты\s+и восстановления пароля/,
      ),
    ).toBeInTheDocument();
  });

  it('добавляет SEO-мета и JSON-LD только для лендинга', () => {
    renderLanding();

    expect(document.title).toBe(
      'Список задач — простой личный планировщик дел',
    );
    expect(
      document.querySelector('meta[name="description"]'),
    ).toHaveAttribute('content', expect.stringContaining('личный планировщик'));

    const script = document.getElementById('page-jsonld');
    expect(script).not.toBeNull();
    const jsonLd = JSON.parse(script!.textContent ?? '{}') as {
      '@graph': Array<Record<string, unknown>>;
    };
    const webApp = jsonLd['@graph'].find(
      (node) => node['@type'] === 'WebApplication',
    );
    const faqPage = jsonLd['@graph'].find(
      (node) => node['@type'] === 'FAQPage',
    );

    expect(webApp).toMatchObject({
      name: 'Список задач',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
    });
    expect(webApp).not.toHaveProperty('aggregateRating');
    expect(faqPage).toBeDefined();
    expect(
      (faqPage as { mainEntity: unknown[] }).mainEntity,
    ).toHaveLength(FAQ_ITEMS.length);
  });

  it('живое демо отмечает, добавляет и удаляет задачи', async () => {
    const user = userEvent.setup();
    renderLanding();

    const demo = screen.getByRole('region', {
      name: 'Живое демо списка задач',
    });
    const progress = within(demo).getByRole('progressbar', {
      name: 'Прогресс в демо',
    });

    expect(progress).toHaveAttribute('aria-valuenow', '33');
    expect(within(demo).getByText('Сделано 1 из 3')).toBeInTheDocument();

    await user.click(
      within(demo).getByRole('checkbox', {
        name: 'Отметить «Позвонить в сервис» в демо',
      }),
    );
    expect(
      within(demo).getByRole('checkbox', {
        name: 'Вернуть «Позвонить в сервис» в демо',
      }),
    ).toBeChecked();
    expect(progress).toHaveAttribute('aria-valuenow', '67');
    expect(within(demo).getByText('Сделано 2 из 3')).toBeInTheDocument();

    const demoInput = screen.getByLabelText('Новая задача в демо');
    await user.type(demoInput, '  Проверить демо  ');
    await user.click(
      screen.getByRole('button', { name: 'Добавить задачу в демо' }),
    );

    const demoList = within(demo).getByRole('list', { name: 'Задачи в демо' });
    const items = within(demoList).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('Проверить демо');
    expect(demoInput).toHaveValue('');
    expect(demoInput).toHaveFocus();
    expect(progress).toHaveAttribute('aria-valuenow', '50');

    await user.click(
      screen.getByRole('button', { name: 'Удалить «Проверить демо» из демо' }),
    );
    expect(
      within(demoList).queryByText('Проверить демо'),
    ).not.toBeInTheDocument();
    expect(within(demoList).getAllByRole('listitem')).toHaveLength(3);
  });

  it('показывает пустое состояние демо и возвращает примеры', async () => {
    const user = userEvent.setup();
    renderLanding();

    const demo = screen.getByRole('region', {
      name: 'Живое демо списка задач',
    });

    for (const title of [
      'Записать идеи для проекта',
      'Купить хлеб и молоко',
      'Позвонить в сервис',
    ]) {
      await user.click(
        within(demo).getByRole('button', {
          name: `Удалить «${title}» из демо`,
        }),
      );
    }

    expect(
      within(demo).getByText(/Демо-список пуст/),
    ).toBeInTheDocument();
    expect(
      within(demo).getByRole('progressbar', { name: 'Прогресс в демо' }),
    ).toHaveAttribute('aria-valuenow', '0');

    await user.click(
      within(demo).getByRole('button', { name: 'Вернуть примеры' }),
    );

    expect(
      within(demo).getByRole('list', { name: 'Задачи в демо' }),
    ).toBeInTheDocument();
    expect(
      within(demo).getByRole('progressbar', { name: 'Прогресс в демо' }),
    ).toHaveAttribute('aria-valuenow', '33');
  });
});

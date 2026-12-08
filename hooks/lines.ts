// What the crab says, by moment, in each language. Short: a bubble is one line.

export type Lang = 'en' | 'ru'
export type Topic =
  | 'climb' | 'party' | 'oops' | 'stroll' | 'click' | 'sleep' | 'woken'
  | 'think' | 'terminal' | 'hammer' | 'read' | 'search' | 'write' | 'web' | 'team' | 'list' | 'plug' | 'magic' | 'toolbox'

export const LINES: Record<Lang, Record<Topic, string[]>> = {
  en: {
    climb: ['Knock knock.', 'Coming up!', 'Did I miss anything?', 'Shift starts now.', 'Hi! Me again.'],
    party: ['Done! Applause, please.', 'Nailed it.', 'Ship it!', 'Another one bites the dust.', 'Too easy.'],
    oops: ['Oops. Not my fault.', 'Well, that was awkward.', 'Let us never speak of this.', 'It worked on my machine.'],
    stroll: ['Nice box you have here.', 'Stretching my legs.', 'Anything else, boss?', 'I could get used to this.', 'Sideways is the best way.'],
    click: ['Hey, that tickles!', 'Boop!', 'I am working here!', 'Careful, I pinch.', 'Again! Again!'],
    sleep: ['Wake me if you need me.', 'Five more minutes…', 'Off duty.'],
    woken: ['Hey! I was sleeping!', 'Who dares wake me?', 'Ugh. Fine, I am up.', 'Five more minutes, I said!', 'Rude.'],
    think: ['Hmm…', 'Thinking very hard.', 'Brain go brrr.', 'Hold on, it is coming.'],
    terminal: ['Typing very fast.', 'Please not rm -rf…', 'Hacker mode on.', 'It is not a bug, it is a crab.'],
    hammer: ['If it breaks, hit harder.', 'Build, you beauty!', 'Tests, brace yourselves.', 'Bonk.'],
    read: ['Reading the manual. Rare.', 'Plot twist on line 42.', 'No spoilers please.', 'Interesting file…'],
    search: ['Where did I put it…', 'Clues everywhere.', 'Elementary, my dear.', 'Found it. Maybe.'],
    write: ['Fixing. Probably.', 'Writing a masterpiece.', 'Just one small change…', 'Art takes time.'],
    web: ['Asking the internet.', 'Surfing, crab style.', 'The web is big.', 'Back in a jiffy.'],
    team: ['Go, little buddy!', 'Delegating like a boss.', 'Teamwork!', 'Run, junior, run!'],
    list: ['Check, check, check.', 'A plan! I love a plan.', 'Making a list.', 'Ticked.'],
    plug: ['Plugging in…', 'Is this thing on?', 'Connected. I think.', 'Zap!'],
    magic: ['Abracadabra!', 'A little skill magic.', 'Watch closely.', 'Ta-da!'],
    toolbox: ['Need a bigger toolbox.', 'The right tool is in here.', 'Wrench? Wrench!'],
  },
  ru: {
    climb: ['Тук-тук.', 'Я на смену!', 'Что пропустил?', 'Снова я.', 'Подвиньтесь.'],
    party: ['Готово! Аплодисменты.', 'Сделано на ура.', 'Можно в прод!', 'Легкотня.', 'Я молодец.'],
    oops: ['Упс. Это не я.', 'Ну, бывает.', 'Сделаем вид, что так и было.', 'У меня всё работало.'],
    stroll: ['Хорошее у тебя поле.', 'Разминаю лапки.', 'Ещё что-нибудь, шеф?', 'Хожу боком, имею право.', 'Красота.'],
    click: ['Щекотно!', 'Буп!', 'Эй, я на работе!', 'Осторожно, ущипну.', 'Ещё! Ещё!'],
    sleep: ['Будите, если что.', 'Ещё пять минуточек…', 'Смена окончена.'],
    woken: ['Эй! Я же спал!', 'Кто посмел меня разбудить?', 'Ну всё, проснулся. Доволен?', 'Я же просил пять минут!', 'Хамство.'],
    think: ['Хмм…', 'Думаю изо всех клешней.', 'Мозг греется.', 'Сейчас, сейчас…'],
    terminal: ['Стучу по клавишам.', 'Только не rm -rf…', 'Режим хакера.', 'Это не баг, это краб.'],
    hammer: ['Не собирается? Молотком!', 'Тесты, держитесь.', 'Бам!', 'Собирайся, родной.'],
    read: ['Читаю. Без спойлеров.', 'Интересный файл…', 'Тут поворот сюжета.', 'Читаю инструкцию. Редкость.'],
    search: ['Где же оно…', 'Ищу, как Шерлок.', 'Улики повсюду.', 'Нашёл. Кажется.'],
    write: ['Правлю. Наверное.', 'Пишу шедевр.', 'Одна маленькая правка…', 'Красиво пишу.'],
    web: ['Спрашиваю интернет.', 'Сёрфлю по-крабьи.', 'Интернет большой.', 'Сейчас вернусь.'],
    team: ['Беги, малыш!', 'Делегирую, как начальник.', 'Командная работа!', 'Помощник, вперёд!'],
    list: ['Галочка, галочка.', 'План! Люблю планы.', 'Без плана никуда.', 'Записал.'],
    plug: ['Втыкаю провод…', 'Оно включено?', 'Подключился. Вроде.', 'Бзз!'],
    magic: ['Абракадабра!', 'Немного магии.', 'Следи за клешнями.', 'Та-дам!'],
    toolbox: ['Нужен ящик побольше.', 'Где-то тут был ключ…', 'Ключ? Ключ!'],
  },
}

import Image from "next/image";
const features = [
  {
    icon: "📖",
    title: "Reading",
    description: "Practice all three sections at your own pace.",
  },
  {
    icon: "🎧",
    title: "Listening",
    description: "Improve your listening skills, one session at a time.",
  },
  {
    icon: "✍️",
    title: "Writing",
    description: "Master Task 1 and Task 2 with consistent practice.",
  },
  {
    icon: "🗣️",
    title: "Speaking",
    description: "Build confidence through daily speaking practice.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#EDF5FB] text-[#344C60]">
      {/* NAVBAR */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-white/70 bg-white/50 px-6 py-4 shadow-sm backdrop-blur-md">
        <a href="/" className="flex items-center gap-2">
          <span className="text-3xl">❄</span>
          <span className="text-lg font-bold tracking-widest">
            WINTER<span className="font-normal">IELTS</span>
          </span>
        </a>

        <div className="hidden items-center gap-8 text-sm font-medium md:flex">
  <a href="#about" className="transition hover:text-[#668DAA]">
    About
  </a>
  <a href="#features" className="transition hover:text-[#668DAA]">
    Features
  </a>
  <a href="#practice" className="transition hover:text-[#668DAA]">
    Practice
  </a>
  <a href="#journey" className="transition hover:text-[#668DAA]">
    Your Journey
  </a>
</div>

<details className="relative md:hidden">
  <summary className="cursor-pointer list-none rounded-full border border-[#DCE9F2] bg-white/70 px-5 py-3 text-sm font-semibold text-[#527FA0]">
    ☰ Menu
  </summary>

  <div className="absolute right-0 top-14 z-50 flex w-48 flex-col gap-4 rounded-2xl border border-[#DCE9F2] bg-white p-5 text-sm font-medium shadow-xl">
    <a href="#about" className="hover:text-[#668DAA]">About</a>
    <a href="#features" className="hover:text-[#668DAA]">Features</a>
    <a href="#practice" className="hover:text-[#668DAA]">Practice</a>
    <a href="#journey" className="hover:text-[#668DAA]">Your Journey</a>
  </div>
</details>

        <div className="flex items-center gap-3">
  <a
    href="/login"
    className="rounded-full border border-[#527FA0] px-5 py-3 text-sm font-semibold text-[#527FA0] transition hover:bg-[#527FA0]/10 active:scale-95"
  >
    Login
  </a>

  <a
    href="/dashboard"
    className="rounded-full bg-[#527FA0] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:shadow-xl active:scale-95"
  >
    Get Started →
  </a>
</div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative mx-4 mt-4 overflow-hidden rounded-[32px] bg-gradient-to-b from-[#BBD9ED] via-[#DCEBF5] to-[#EDF5FB] px-6 pt-20 pb-0 md:mx-8 md:pt-28">
        
        {/* Snow decorations */}
        {/* Falling Snow */}
<div className="pointer-events-none absolute inset-0 overflow-hidden">
  <span className="snowflake left-[10%] text-sm" style={{ animationDuration: "8s", animationDelay: "0s" }}>❄</span>
  <span className="snowflake left-[25%] text-xs" style={{ animationDuration: "11s", animationDelay: "2s" }}>✧</span>
  <span className="snowflake left-[45%] text-sm" style={{ animationDuration: "9s", animationDelay: "4s" }}>❄</span>
  <span className="snowflake left-[65%] text-xs" style={{ animationDuration: "12s", animationDelay: "1s" }}>✧</span>
  <span className="snowflake left-[82%] text-sm" style={{ animationDuration: "10s", animationDelay: "3s" }}>❄</span>
  <span className="snowflake left-[92%] text-xs" style={{ animationDuration: "13s", animationDelay: "5s" }}>✧</span>
</div>
        <div className="pointer-events-none absolute left-[10%] top-12 text-3xl text-white/80">
          ❄
        </div>
        <div className="pointer-events-none absolute right-[15%] top-24 text-2xl text-white">
          ✧
        </div>
        <div className="pointer-events-none absolute left-[20%] bottom-32 text-xl text-white">
          ✧
        </div>
        <div className="pointer-events-none absolute right-[8%] bottom-40 text-3xl text-white/80">
          ❄
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <span className="inline-block rounded-full border border-white/70 bg-white/50 px-5 py-2 text-xs font-semibold tracking-[0.2em] text-[#527FA0]">
            ✦ YOUR LITTLE WINTER STUDY RETREAT ✦
          </span>

          <h1 className="mt-8 font-serif text-5xl font-semibold leading-tight text-[#344C60] md:text-7xl">
            A little progress,
            <br />
            <span className="font-normal italic text-[#668DAA]">
              a brighter future.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-xl text-base leading-8 text-[#536F86] md:text-lg">
            Make your IELTS journey a little more magical.
            Create a personalized study plan, track your progress,
            and reach your dream score one winter day at a time.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a
              href="/dashboard"
              className="rounded-full bg-[#527FA0] px-8 py-4 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl active:scale-95"
            >
              Start Your Journey →
            </a>

            <a
              href="#features"
              className="rounded-full border border-[#8EADC4] bg-white/60 px-8 py-4 text-sm font-semibold text-[#527FA0] transition hover:shadow-xl active:scale-95"
            >
              Explore Features
            </a>
          </div>
        </div>

{/* WINTER LANDSCAPE */}
<div
  className="relative z-10 -mx-6 mt-14 md:mt-16"
  style={{
    maskImage:
      "linear-gradient(to bottom, transparent 0%, black 13%, black 82%, transparent 100%)",
    WebkitMaskImage:
      "linear-gradient(to bottom, transparent 0%, black 13%, black 82%, transparent 100%)",
  }}
>
  <Image
    src="/images/winter-cabin.png"
    alt="Watercolor winter cabin with snowy pine trees, a fox, and a deer"
    width={1648}
    height={928}
    priority
    className="block h-auto w-full"
  />
</div>
      </section>
      <div className="pointer-events-none absolute left-10 top-16 text-4xl text-[#C5DCEB]/70">
  ❄
</div>

<div className="pointer-events-none absolute right-12 bottom-16 text-4xl text-[#C5DCEB]/70">
  ✧
</div>

      {/* ABOUT SECTION */}<section id="about" className="relative mx-auto max-w-6xl overflow-hidden px-6 py-28 text-center">
      
        <div className="flex items-center justify-center gap-3">
  <span className="text-xl text-[#A9C9DF]">❄</span>
  <span className="text-sm font-semibold tracking-[0.25em] text-[#769BB9]">
    YOUR WINTER STUDY COMPANION
  </span>
  <span className="text-xl text-[#A9C9DF]">✧</span>
</div>

        <h2 className="mt-4 font-serif text-4xl font-semibold text-[#344C60] md:text-5xl">
          Your goals deserve a plan.
        </h2>

        <p className="mx-auto mt-6 max-w-2xl leading-8 text-[#657F94]">
          Studying for IELTS doesn't have to feel overwhelming.
          Build a routine that fits your schedule, focus on the skills
          that matter most, and celebrate every little achievement.
        </p>
      </section>

      {/* FEATURES */}
      <section id="features" className="bg-white/60 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <span className="text-sm font-semibold tracking-[0.2em] text-[#769BB9]">
              FOUR SKILLS, ONE JOURNEY
            </span>
            <h2 className="mt-4 font-serif text-4xl font-semibold text-[#344C60]">
              Your IELTS Study Corner
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
  const href =
  feature.title === "Reading"
    ? "/practice/reading"
    : feature.title === "Listening"
      ? "/practice/listening"
      : feature.title === "Writing"
        ? "/practice/writing"
        : "/practice/speaking";

  const Card = (
    <div className="group relative h-full overflow-hidden rounded-3xl border border-[#DCE9F2] bg-gradient-to-br from-white to-[#F4F9FD] p-7 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-[#AFCBDF] hover:shadow-xl"
              >
                <div className="pointer-events-none absolute right-5 top-4 text-3xl text-[#DCEAF4] transition-transform duration-500 group-hover:rotate-12 group-hover:scale-125">
  ✧
</div>
                <span className="inline-block text-4xl transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6">
  {feature.icon}
</span>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-[#344C60]">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#71879A]">
                  {feature.description}
                </p>
                  </div>
  );

  return href ? (
    <a key={feature.title} href={href} className="block h-full">
      {Card}
    </a>
  ) : (
    <div key={feature.title} className="h-full">
      {Card}
    </div>
  );
})}
          </div>
        </div>
      </section>

      
{/* PRACTICE SECTION */}
<section id="practice" className="relative px-6 py-24">
  <div className="mx-auto max-w-6xl text-center">
    <span className="text-sm font-semibold tracking-[0.2em] text-[#769BB9]">
      YOUR NEXT LITTLE CHALLENGE
    </span>

    <h2 className="mt-4 font-serif text-4xl font-semibold text-[#344C60]">
      Find Your Practice Corner
    </h2>

    <p className="mx-auto mt-5 max-w-xl leading-8 text-[#71879A]">
      Choose a skill, take your time, and make every practice session count.
    </p>

    <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
  {[
    {
      icon: "📖",
      title: "Reading",
      description: "Explore passages and sharpen your reading skills.",
      href: "/practice/reading",
    },
    {
      icon: "🎧",
      title: "Listening",
      description: "Train your ears and improve comprehension.",
      href: "/practice/listening",
    },
    {
      icon: "✍️",
      title: "Writing",
      description: "Master IELTS Writing Task 1 and Task 2.",
      href: "/practice/writing",
    },
    {
      icon: "🗣️",
      title: "Speaking",
      description: "Build confidence through speaking practice.",
      href: "/practice/speaking",
    },
  ].map((item) => (
    <a
      key={item.title}
      href={item.href}
      className="group rounded-3xl border border-[#DCE9F2] bg-white/80 p-7 text-left shadow-sm transition duration-500 hover:-translate-y-2 hover:border-[#AFCBDF] hover:shadow-xl"
    >
      <span className="text-4xl transition-transform group-hover:scale-110">
        {item.icon}
      </span>

      <h3 className="mt-5 font-serif text-2xl font-semibold text-[#344C60]">
        {item.title} Practice
      </h3>

      <p className="mt-3 text-sm leading-7 text-[#71879A]">
        {item.description}
      </p>

      <p className="mt-6 text-sm font-semibold text-[#668DAA]">
        Start Practicing →
      </p>
    </a>
  ))}
</div>
  </div>
</section>

      {/* CALL TO ACTION */}
      <section id="journey" className="px-6 py-24">
        <div className="mx-auto max-w-4xl rounded-[32px] bg-gradient-to-br from-[#D5E7F3] to-[#B9D3E6] px-8 py-16 text-center shadow-sm">
          <span className="text-5xl">☕</span>

          <h2 className="mt-6 font-serif text-4xl font-semibold text-[#344C60] md:text-5xl">
            Ready for your next chapter?
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-8 text-[#536F86]">
            Your IELTS journey starts with one small step.
            Let's make this winter count!
          </p>

          <a
            href="/dashboard"
            className="mt-8 inline-block rounded-full bg-[#527FA0] px-9 py-4 text-sm font-semibold text-white shadow-md transition hover:-translate-y-1 hover:bg-[#344C60]"
          >
            Build My Study Plan →
          </a>

          <p className="mt-6 text-sm text-[#668DAA]">
            Made with ❄ and a little winter magic.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#D7E5EF] px-6 py-8 text-center">
        <p className="text-sm text-[#71879A]">
          ❄ WINTER IELTS · Your little study sanctuary 🦊
        </p>
        <p className="mt-2 text-xs text-[#91A7B8]">
          One snowflake, one step, one achievement at a time.
        </p>
      </footer>
    </main>
  );
}


const steps = ["Link phone", "Consent", "Optional camera"];

export function SetupProgress({ activeStep }: { activeStep: 1 | 2 | 3 }) {
  return (
    <ol
      aria-label="Student setup progress"
      className="mb-6 grid list-none grid-cols-3 gap-2 p-0 sm:mb-8 sm:gap-4"
    >
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const active = stepNumber === activeStep;
        const complete = stepNumber < activeStep;
        return (
          <li
            aria-current={active ? "step" : undefined}
            className={`min-w-0 text-[10px] leading-4 sm:text-xs ${
              active || complete
                ? "font-bold text-[#007f73]"
                : "text-[#49686c]"
            }`}
            key={step}
          >
            <span
              aria-hidden="true"
              className={`mb-2 block h-1 rounded-full ${
                active || complete ? "bg-[#007f73]" : "bg-[#d7e5e1]"
              }`}
            />
            {stepNumber}. {step}
          </li>
        );
      })}
    </ol>
  );
}

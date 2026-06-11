# add-child-component

Generates a kid-friendly React component for the child app with accessibility and
large-text defaults baked in.

## Usage

```
/add-child-component <ComponentName> [description]
```

- `ComponentName` — PascalCase name of the component
- `description`   — optional one-line description of what it does

## Example

```
/add-child-component QuizCard Shows a single quiz question with multiple-choice answers
```

## Rules for generated components

1. File goes in `apps/child/components/<ComponentName>.tsx`.
2. Named export only (`export function ComponentName`).
3. Props interface defined directly above the component (no separate file).
4. Minimum font size: `text-lg` (18px). Prefer `text-xl` for primary text.
5. All interactive elements must have an `aria-label` or visible label.
6. Rounded corners everywhere (`rounded-2xl` or larger).
7. Colours from the `spark` palette defined in `tailwind.config.ts`.
8. No `any` types. No inline styles (use Tailwind classes).
9. Add a brief `// Why:` comment only if a layout decision would surprise a reader.

## Template

```tsx
interface <ComponentName>Props {
  // TODO: define props
}

export function <ComponentName>({ ...props }: <ComponentName>Props) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      {/* TODO: implement */}
    </div>
  );
}
```

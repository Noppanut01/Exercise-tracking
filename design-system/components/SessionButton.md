# SessionButton

The extra-large button for the workout session: 88px tall (`tap-session-xl`), full width, `radius-xl`, `button-xl` type. It is meant to be hit at arm's length with a sweaty thumb.

## Use
- **Done** (`primary`) on a reps-based exercise: the user taps it after finishing the reps of the set.
- **Start next set** (`primary`) after a rest has finished. The app never moves on by itself for reps-based work.
- **Finish & log** (`primary`) on the finish screen.
- **Skip rest** (`secondary`) during a rest countdown.
- Exactly one SessionButton per session state. Pause and Quit are 64px icon buttons beside it, never another SessionButton.

## Consumer provides
A label (verb, 1 to 3 words, Thai or English), a leading icon (`check`, `play`, `skip`) and the handler. Pressed scales to 0.97; under reduced motion it only changes colour.

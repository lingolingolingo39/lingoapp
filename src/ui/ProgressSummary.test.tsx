import { render, screen } from '@testing-library/react-native';

import { ProgressSummary } from './ProgressSummary';

test('shows progress out of the goal', async () => {
  await render(
    <ProgressSummary
      done={157}
      goal={200}
      verbs={60}
      adjectives={35}
      nouns={62}
      mastered={4}
      usedOnce={73}
    />,
  );
  expect(screen.getByText('157 / 200')).toBeTruthy();
  expect(screen.getByText('Verbs 60 · Adj 35 · Nouns 62')).toBeTruthy();
});

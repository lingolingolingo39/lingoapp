import { render, screen } from '@testing-library/react-native';

import { ProgressRing } from './ProgressRing';

test('shows done and goal', async () => {
  await render(<ProgressRing done={157} goal={200} />);
  expect(screen.getByLabelText('157 of 200 words')).toBeTruthy();
  expect(screen.getByText('core words used')).toBeTruthy();
});

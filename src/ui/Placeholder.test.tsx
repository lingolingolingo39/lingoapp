import { render, screen } from '@testing-library/react-native';

import { Placeholder } from './Placeholder';

test('renders title and note', async () => {
  await render(<Placeholder emoji="🏠" title="Home" note="Coming soon" />);
  expect(screen.getByText('Home')).toBeTruthy();
  expect(screen.getByText('Coming soon')).toBeTruthy();
});

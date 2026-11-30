import { fireEvent, render, screen } from '@testing-library/react-native';

import { BATCHES } from '../core/batches';
import { WorldMap } from './WorldMap';

test('tapping a pin selects that set', async () => {
  const onSelect = jest.fn();
  await render(<WorldMap batches={BATCHES} selectedId={1} onSelect={onSelect} />);
  fireEvent.press(screen.getByLabelText('Set 6: Dravidian'));
  expect(onSelect).toHaveBeenCalledWith(6);
});

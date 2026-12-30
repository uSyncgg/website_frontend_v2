import { fireEvent, render, screen } from '@testing-library/react';
import { SearchSelect } from './SearchSelect';

// How a host changes the ruleset of an event they run (ManageEvent).

const rulesets = [
    { value: 'cdl', label: 'CDL Competitive Settings' },
    { value: 'codagent', label: 'CodAgent' },
];
const onChange = jest.fn();
const openList = () => {
    onChange.mockClear();
    render(
        <>
            <label htmlFor="ruleset">Ruleset</label>
            <SearchSelect
                id="ruleset"
                value="cdl"
                options={rulesets}
                onChange={onChange}
                searchPlaceholder="Search rulesets"
            />
        </>,
    );
    fireEvent.click(screen.getByLabelText('Ruleset'));
};
const search = () => screen.getByLabelText('Search rulesets');
const offered = () => screen.getAllByRole('option').map((option) => option.textContent);

it('narrows the options to what is typed, and picks one', () => {
    openList();
    expect(offered()).toEqual(['CDL Competitive Settings', 'CodAgent']);
    fireEvent.change(search(), { target: { value: 'coda' } });
    expect(offered()).toEqual(['CodAgent']);
    fireEvent.mouseDown(screen.getByRole('option', { name: 'CodAgent' }));
    expect(onChange).toHaveBeenCalledWith('codagent');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('closes on Escape without picking', () => {
    openList();
    fireEvent.keyDown(search(), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
});

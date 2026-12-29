import { Component } from 'react';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Paper from '@mui/material/Paper';
import { getStateAbbreviation } from '../regionConfig';
import { getRoasterKey } from '../roasterUtils';
import { getBrewedRoasterKey } from '../brewedRoasters';

function sortRoastersByName(roasters) {
  return [...roasters].sort((a, b) =>
    (a.Roaster ?? '').toLowerCase().localeCompare((b.Roaster ?? '').toLowerCase())
  );
}

class CoffeeTable extends Component {

  constructor(props) {
    super(props);
    this.newTab = this.newTab.bind(this);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.dataMapsProp !== this.props.dataMapsProp) {
      this.setState({ data: sortRoastersByName(this.props.dataMapsProp), order: 'desc' });
    }
  }

  // Prevent onClick event bubbling in nested components from opening multiple new tabs
  newTab(e, url) {
    e.preventDefault();
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // Move props to state so table can sort on state
  state = {
    data: sortRoastersByName(this.props.dataMapsProp),
    order: "desc"
  }

  // Table sorting
  sort(column) {
    const sortedList = [...this.props.dataMapsProp];
    const newOrder = this.state.order === "asc" ? "desc" : "asc";
    const sortValue = (v1, v2) => {
      if (column === "city") return v1.id - v2.id;
      return (v1[column] ?? "")
        .toLowerCase()
        .localeCompare((v2[column] ?? "").toLowerCase());
    };
    if (newOrder === "desc") {
      sortedList.sort((a, b) => sortValue(a, b));
    } else {
      sortedList.sort((a, b) => sortValue(b, a));
    }
    this.setState({ data: sortedList, order: newOrder, column: column });
  }

  render() {

    return (
      <TableContainer component={Paper}>
        <Table size="small" stickyHeader aria-label="Coffee Table">
          <TableHead>
            <TableRow>
              {this.props.dataHeaderProp && this.props.dataHeaderProp.map((val) => (
                <TableCell
                  align={val.label === 'City' ? 'right' : undefined}
                  key={val.label}
                  onClick={() => this.sort(val.label)}
                >
                  <TableSortLabel
                    // Who says UX isn't fun?
                    // https://ux.stackexchange.com/questions/37564/use-up-or-down-arrow-to-represent-sort-ascending-at-table-header
                    className={val.label === 'City' ? 'CitySortLabel' : undefined}
                    sx={val.label === 'City' ? { flexDirection: 'row-reverse' } : undefined}
                    direction={this.state.order === "desc" ? "asc" : "desc"}>
                    {val.label}
                  </TableSortLabel>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {this.state.data.map((row) => (
              <TableRow
                onClick={row.URL ? (e) => this.newTab(e, row.URL) : undefined}
                style={{ cursor: row.URL ? 'pointer' : 'default' }}
                key={getRoasterKey(row)}
                hover
              >
                <TableCell component="th" scope="row">
                  <div className="roaster-name-cell">
                    <label
                      className="roaster-brewed-checkbox"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Brewed: ${row.Roaster}`}
                        checked={(this.props.brewedRoasterKeysProp ?? new Set())
                          .has(getBrewedRoasterKey(row))}
                        onChange={() => this.props.onToggleBrewedRoasterProp?.(row)}
                      />
                    </label>
                    <span>
                      {row.URL
                        ? <a href={row.URL} target="_blank" rel="noopener noreferrer">{row.Roaster}</a>
                        : row.Roaster}
                    </span>
                  </div>
                </TableCell>
                <TableCell align="right">{row.City}, {getStateAbbreviation(row.State)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }
}

export default CoffeeTable;
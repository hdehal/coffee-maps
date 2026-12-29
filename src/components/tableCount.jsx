import { Component } from 'react';
import Typography from '@mui/material/Typography';

class TableCount extends Component {
    render() {
        return (
            <Typography className="TableCount">
                TOTAL IN REGION: {this.props.rowCountProp}
            </Typography>
        );
    }
}

export default TableCount;
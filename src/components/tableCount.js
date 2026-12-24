import React, { Component } from 'react';
import Typography from '@material-ui/core/Typography';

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
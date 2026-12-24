import React, { Component } from 'react';
import AppBar from '@material-ui/core/AppBar';
import Toolbar from '@material-ui/core/Toolbar';
import Typography from '@material-ui/core/Typography';
import Button from '@material-ui/core/Button';
import IconButton from '@material-ui/core/IconButton';
import TableCount from './tableCount';
import github_mark from '../images/github_mark.png';
import { REGIONS } from '../regionConfig';

class Header extends Component {

    render() {

        const { regionProp, rowCountProp } = this.props;
        const currentRegion = REGIONS[regionProp];
        const otherRegionKey = regionProp === 'bayarea' ? 'pnw' : 'bayarea';
        const otherRegion = REGIONS[otherRegionKey];
        const editDataUrl = `https://github.com/hdehal/coffee-maps/edit/master/src/data/${currentRegion.dataFile}`;

        return (
            <div id="header">
                <AppBar position="static">
                    <Toolbar>
                        <Typography variant="h6" id="logo">
                            <span aria-hidden="true">☕</span> Coffee Roasters (
                            {regionProp === 'bayarea' ? currentRegion.label : (
                                <a id="RegionSwitch" href={`?region=${otherRegionKey}`} aria-label={`View ${otherRegion.label}`}>
                                    {otherRegion.label}
                                </a>
                            )}
                            &nbsp;|&nbsp;
                            {regionProp === 'pnw' ? currentRegion.label : (
                                <a id="RegionSwitch" href={`?region=${otherRegionKey}`} aria-label={`View ${otherRegion.label}`}>
                                    {otherRegion.label}
                                </a>
                            )}
                            )
                        </Typography>
                        <TableCount rowCountProp={rowCountProp} />
                        <a href={editDataUrl} target="_blank" rel="noopener noreferrer">
                            <Button
                                variant="contained"
                                size="small">
                                Add<span id="RoasterButtonMobile">&nbsp;Roaster</span>
                            </Button>
                        </a>
                        <a href="https://github.com/hdehal/coffee-maps" target="_blank" rel="noopener noreferrer">
                            <IconButton
                                className="GitHub"
                                variant="outlined"
                                size="small">
                                <img className="GitHub" src={github_mark} alt="Hosted on GitHub" />
                            </IconButton>
                        </a>
                    </Toolbar>
                </AppBar>
            </div>
        );
    }
}

export default Header;

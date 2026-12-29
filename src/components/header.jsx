import { Component } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TableCount from './tableCount.jsx';
import github_mark from '../images/github_mark.png';
import { REGIONS } from '../regionConfig';

class Header extends Component {

    render() {

        const { regionProp, rowCountProp } = this.props;
        const currentRegion = REGIONS[regionProp];
        const otherRegionKey = regionProp === 'bayarea' ? 'pnw' : 'bayarea';
        const otherRegion = REGIONS[otherRegionKey];

        return (
            <div id="header">
                <AppBar position="static">
                    <Toolbar>
                        <Typography variant="h6" id="logo">
                            <span aria-hidden="true">☕</span> <span className="isMobile">Coffee</span> Roasters (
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
                        <Button
                            component="a"
                            href="https://github.com/hdehal/coffee-maps/tree/master#add-a-roaster-to-the-list"
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="contained"
                            size="small"
                            sx={{
                                bgcolor: 'common.white',
                                color: 'primary.dark',
                                '&:hover': { bgcolor: 'grey.100' },
                                '&.Mui-focusVisible': {
                                    outline: '3px solid',
                                    outlineColor: 'common.white',
                                    outlineOffset: '2px',
                                },
                            }}
                        >
                            +Add<span className="isMobile">&nbsp;Roaster</span>
                        </Button>
                        <a href="https://github.com/hdehal/coffee-maps" target="_blank" rel="noopener noreferrer">
                            <IconButton
                                className="GitHub"
                                size="small">
                                <img
                                    className="GitHub"
                                    src={github_mark}
                                    alt="Hosted on GitHub"
                                    width="24"
                                    height="24"
                                />
                            </IconButton>
                        </a>
                    </Toolbar>
                </AppBar>
            </div>
        );
    }
}

export default Header;

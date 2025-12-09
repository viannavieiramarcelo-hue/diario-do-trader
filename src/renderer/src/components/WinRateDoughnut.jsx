import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import PropTypes from 'prop-types'

ChartJS.register(ArcElement, Tooltip, Legend)

const WinRateDoughnut = ({ winRate, payoff }) => {
    const data = {
        labels: ['Win', 'Loss'],
        datasets: [
            {
                data: [winRate, 100 - winRate],
                backgroundColor: [
                    '#3b82f6', // Blue 500 (Project Standard)
                    'rgba(255, 255, 255, 0.05)' // Transparent/Dark
                ],
                borderWidth: 0,
                cutout: '75%'
            }
        ]
    }

    const options = {
        plugins: {
            legend: { display: false },
            tooltip: { enabled: false }
        }
    }

    return (
        <div style={{ position: 'relative', width: '118px', height: '118px' }}>
            <Doughnut data={data} options={options} />
            <div
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%'
                }}
            >
                <span
                    style={{
                        fontSize: '1.33rem',
                        fontWeight: '700',
                        color: '#e5e7eb', // Gray 200
                        lineHeight: '1'
                    }}
                >
                    {payoff}
                </span>
                <span
                    style={{
                        fontSize: '0.74rem',
                        color: '#9ca3af', // Gray 400
                        marginTop: '2px',
                        textTransform: 'lowercase'
                    }}
                >
                    risco/retorno
                </span>
            </div>
        </div>
    )
}

WinRateDoughnut.propTypes = {
    winRate: PropTypes.number.isRequired,
    payoff: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired
}

export default WinRateDoughnut

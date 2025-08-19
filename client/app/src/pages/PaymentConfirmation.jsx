import ConfirmationScreen from '../components/ConfirmationScreen';

const PaymentConfirmation = () => {
    return (
        <ConfirmationScreen
            title="Payment Successful!"
            message="Thank you for your purchase. You will be redirected to your profile page shortly."
            redirectPath="/profile"
        />
    );
};

export default PaymentConfirmation;

